// DEC05B: "In This Town, Gravity Turns Off at Noon"  (genre test: a rule town without a monster; third-person narrator; about 108 s; town set at noon)
// Pure data + pose functions so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line, clock ('hh:mm' | [[at, 'hh:mm'], ...]: the on-screen clock AND the tower clock), shots, cutAt, wide (big shadow area, no depth of field), act(stage, ctx), sfx, music }
// Stage space (blender/library/town.py): x right, y up, z toward the viewer.  Main Street runs along x at z = 0; the family's lamp post stands where the square begins, at (0, -5.4) (built in setup: a copy of the town's street lamps).
// The square is x -7..7, z -19.5..-4.7: fountain (0, -10) r 2.4, the mayor's net over (0, -16.4) with its rim 7.5 m up (blender/library/gravity.py), town hall + clock behind it.
// Gravity is OFF from 12:00 to 12:04 and comes back at 12:05.  g = 1 means floating, g = 0 means standing on the ground.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { seg, smooth, easeOut, easeIn, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { TOWN_SET, townDay } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 45], y: [0.05, 60], z: [-40, 25] } };
const CROWD = ['pickle', 'baker', 'postie', 'officer', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'dad', 'mum', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro'];
const resize = (d, k) => ({ ...d, scale: +(d.scale * k).toFixed(3), height: +(d.height * k).toFixed(3), leg: +(d.leg * k).toFixed(3) });
// Max (kid) is the big brother, Poppy (girl) the little sister: the same two rigs as in the other town episodes, resized so that she is the smaller one
export const characters = { kid: resize(TOWN_CAST.kid_cap, 1.1), girl: resize(TOWN_CAST.kid_pigtails, 0.88), grandma: TOWN_CAST.grandma, mayor: TOWN_CAST.mayor, ...Object.fromEntries(CROWD.map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const hash = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// 'w:word+0.2' -> seconds into the beat (the same notation as cutAt / sfx)
const W = (c, a) => { if (typeof a !== 'string') return a < 0 ? c.dur + a : a; const m = a.match(/^w:([a-z0-9]+)([+-][\d.]+)?$/); return c.w(m[1]) + (m[2] ? +m[2] : 0); };

// ---- marks
const LP = [0, -5.4], RING = [0.16, 1.2, -5.4], MAXY = 1.75;                             // the family's lamp post, the hook of the ring where the ropes are tied
const NC = [0, -16.4], RIM = 7.5;                                      // the net
const sag = (x, z) => -1.5 * (1 - (x / 4) ** 2) * (1 - (z / 3) ** 2);  // how deep the net hangs at (x, z) from its centre
const S0 = [0.2, 12.8, -10.0], S1 = [0.1, 11.3, -16.0];                 // where the two are stuck, where the sneeze takes them (over the net)
const MG = [-1.4, -12.9];                                              // where the mayor gloats
const MB = [-2.2, -6.3];                                                // where he stands the next day

// ---- cameras used more than once
const FAM = { pos: [0.9, 1.25, -0.4], look: [0.1, 2.3, -5.4], fov: 56 };                        // the family at the lamp post, the square and the town hall behind
const TOWER = { pos: [0.6, 8.3, -15.6], look: [0, 9.6, -22.8], fov: 30 };                   // the tower clock
const NETLOW = { pos: [2.4, 1.4, -3.8], look: [0.4, 5.0, -16.4], fov: 50 };                 // the net from the ground
const SIGNCU = { pos: [-3.05, 1.6, -10.0], look: [-3.05, 1.55, -13.3], fov: 50 };

// ---- setup (runs once)
export async function setup(s, THREE) {
  townDay(s, THREE, {}); s.T3 = THREE; s.lib = {}; s.UP = new THREE.Vector3(0, 1, 0);
  for (const ch of Object.values(s.chars)) ch.group.rotation.order = 'YXZ';
  const reg = (o, v = false) => { s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v }); o.visible = v; return o; };
  const gl = new GLTFLoader();
  for (const f of ['prop_town_pack', 'prop_town_vehicles', 'prop_gravity_pack']) {
    const g = (await gl.loadAsync(`/models/lib/${f}.glb`)).scene; s.scene.add(g); g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (o.name && !s.lib[o.name]) s.lib[o.name] = o; });
    for (const o of [...g.children]) { s.scene.attach(o); o.position.set(0, 0, 0); reg(o); }
  }
  const L = s.lib, clone = (name, n) => Array.from({ length: n }, () => { const o = L[name].clone(true); s.scene.add(o); return reg(o); });
  // the net stands in front of the town hall all the time; its moving parts go back to rest every frame
  L.NetRoot.position.set(NC[0], 0, NC[1]); reg(L.NetRoot, true); for (const n of ['NetTipPivot', 'NetMesh', 'NetKnotFL', 'NetKnotFR']) reg(L[n], true);
  const lab = { w: 1.3, h: 0.7, bg: '#F7EBCF', color: '#B5121B', font: 'bold 118px "DejaVu Sans", sans-serif' };
  s.signA = reg(s.label(L.NetSignLabel, ['WHAT LANDS', 'HERE IS', 'MINE'], lab), true);
  s.signB = reg(s.label(L.NetSignLabel, ['WHAT LANDS', 'HERE IS', 'MINE'], { ...lab, draw(c, cv) {
    c.strokeStyle = '#1E4FB5'; c.lineWidth = 22; c.lineCap = 'round'; c.beginPath(); c.moveTo(300, cv.height * 0.86); c.lineTo(725, cv.height * 0.78); c.stroke();
    c.fillStyle = '#1E4FB5'; c.font = 'bold 128px "DejaVu Sans", sans-serif'; c.save(); c.translate(820, cv.height * 0.6); c.rotate(-0.16); c.fillText('OURS', 0, 0); c.restore(); } }), false);
  // the mayor's iron boots: one pair on his legs, one pair that stays on the ground when somebody opens the buckles
  s.bootsG = ['L', 'R'].map(k => { const o = L['IronBoot' + k].clone(true); s.scene.add(o); o.scale.setScalar(characters.mayor.scale); reg(o); o.buckle = o.getObjectByName('IronBuckle' + k); reg(o.buckle, true); return o; });
  for (const [k, leg] of [['L', s.mayor.legL], ['R', s.mayor.legR]]) { const o = L['IronBoot' + k]; s.rest.delete(o); leg.add(o); o.position.set(0, -0.403, 0); o.rotation.set(0, 0, 0); o.visible = true; }
  s.hats = [L.FloatHat, ...clone('FloatHat', 3)]; s.bikes = [L.Bicycle, ...clone('Bicycle', 1)];
  s.thing = { Car: L.Car, bike0: s.bikes[0], bike1: s.bikes[1], hat0: s.hats[0], hat1: s.hats[1], hat2: s.hats[2], hat3: s.hats[3], ...Object.fromEntries(['Suitcase', 'Crate', 'Skateboard', 'Ball', 'TrafficCone', 'Trolley', 'ShoppingBag', 'Newspaper', 'KiteRoot', 'BalloonsRoot', 'IceCream'].map(n => [n, L[n]])) };
  // code-built glue: ropes, water that leaves the fountain, apples from the stall, the postie's letters, a flower pot, a knot
  s.ropes = Array.from({ length: 18 }, () => s.prim('cyl', [0.016, 0.016, 1], { color: '#C9A45C', rough: 0.9, visible: false }));
  s.blobs = Array.from({ length: 12 }, () => s.prim('sphere', [0.12], { color: '#7fd0f5', rough: 0.08, visible: false }));
  s.apples = Array.from({ length: 8 }, (_, i) => s.prim('sphere', [0.065], { color: i % 3 ? '#D9372F' : '#7CC36A', rough: 0.35, visible: false }));
  s.letters = Array.from({ length: 7 }, () => s.prim('box', [0.2, 0.004, 0.13], { color: '#FBF7EC', visible: false }));
  s.pot = s.prim('group', [], { visible: false }); s.prim('cyl', [0.15, 0.1, 0.22], { color: '#C8643C', rough: 0.8, parent: s.pot, pos: [0, 0.11, 0] }); s.prim('sphere', [0.17], { color: '#E0409A', parent: s.pot, pos: [0, 0.32, 0] });
  s.shards = Array.from({ length: 7 }, (_, i) => s.prim('box', [0.09, 0.03, 0.07], { color: i % 3 ? '#C8643C' : '#E0409A', visible: false }));
  s.knot = s.prim('sphere', [0.045], { color: '#A9813F', rough: 0.9, visible: false });
  { const iron = { color: '#2F4858', rough: 0.5 }; s.prim('cyl', [0.16, 0.16, 0.3], { ...iron, pos: [LP[0], 0.15, LP[1]] }); s.prim('cyl', [0.065, 0.065, 3.3], { ...iron, pos: [LP[0], 1.8, LP[1]] }); s.prim('box', [0.44, 0.07, 0.44], { ...iron, pos: [LP[0], 3.47, LP[1]] });
    s.prim('box', [0.34, 0.44, 0.34], { color: '#FFF3C4', emissive: '#FFF3C4', ei: 0.6, rough: 0.3, pos: [LP[0], 3.72, LP[1]] }); s.prim('cyl', [0.02, 0.27, 0.26], { ...iron, pos: [LP[0], 4.07, LP[1]] }); }
  s.puff = Array.from({ length: 6 }, () => s.prim('sphere', [0.1], { color: '#ffffff', rough: 1, visible: false, cast: false }));
}

// ---- the clock: every beat inherits the time of the beat before it
const hourOf = t => +t.split(':')[0] + +t.split(':')[1] / 60;
function clockNow(b, c) {
  let cur = b._clock0 ?? '12:00', prev = cur, since = 9;
  for (const [a, text] of Array.isArray(b.clock) ? b.clock : b.clock ? [[0, b.clock]] : []) { const ta = W(c, a); if (c.t >= ta) { prev = cur; cur = text; since = c.t - ta; } }
  return lerp(hourOf(prev), hourOf(cur), easeOut(sat(since / 0.14)));
}
export function base(s, c) {
  const b = BEAT[c.id];
  for (const n of ALL) s[n].hide();
  s.nRope = 0;
  life.townAmbient(s, c.T, { wind: 0.25, hour: clockNow(b, c), fountain: b.fountain ?? 0 });
  const h = b.wide ? 34 : 14; Object.assign(s.key.shadow.camera, { left: -h, right: h, top: h, bottom: -h }); s.key.shadow.camera.updateProjectionMatrix(); s.fx.dof = !b.wide && !b.sharp;
  s.lib.IronBootL.visible = s.lib.IronBootR.visible = !b.bootsOff;
  s.signA.visible = !b.ours; s.signB.visible = !!b.ours;
}

// ---- helpers
const put = (s, n, x, z, f = 0, y = 0) => { s[n].group.visible = true; return s[n].at(x, z, f, y); };
const show = (o, p, r = [0, 0, 0], sc = 1) => { o.visible = true; o.position.set(p[0], p[1], p[2]); o.rotation.set(r[0], r[1], r[2]); o.scale.setScalar(sc); return o; };
// a body in the air: p = the middle of the body, angles in degrees (yaw 0 = faces +z, pitch > 0 = head forward, roll > 0 = head toward its own right)
function fl(s, n, p, yaw = 0, pitch = 0, roll = 0) {
  const ch = s[n], g = ch.group; g.visible = true; g.rotation.set(rad(pitch), rad(yaw), rad(roll), 'YXZ');
  const up = new s.T3.Vector3(0, ch.height * 0.5, 0).applyEuler(g.rotation); g.position.set(p[0] - up.x, p[1] - up.y, p[2] - up.z); return ch;
}
const handPos = (s, ch, hand = 'R') => { ch.group.updateWorldMatrix(true, true); return (hand === 'L' ? ch.armL : ch.armR).localToWorld(new s.T3.Vector3(0, -0.29, 0)); };
const mid = (s, ch) => { ch.group.updateWorldMatrix(true, false); return new s.T3.Vector3(0, ch.height * 0.5 / ch.scale, 0).applyMatrix4(ch.group.matrixWorld).toArray(); };
function grab(s, ch, P, hand = 'R') { const v = handPos(s, ch, hand), g = ch.group.position; g.set(g.x + P[0] - v.x, g.y + P[1] - v.y, g.z + P[2] - v.z); return ch; }
function rope(s, a, b, r = 1) {
  const o = s.ropes[s.nRope++]; if (!o) return; const A = new s.T3.Vector3(...a), d = new s.T3.Vector3(...b).sub(A), len = Math.max(0.01, d.length());
  o.visible = true; o.position.copy(A).addScaledVector(d, 0.5); o.scale.set(r, len, r); o.quaternion.setFromUnitVectors(s.UP, d.normalize());
}
// Somebody holds on with one hand while the body floats up sideways like a flag.  P = [x, y, z] of the grip.
// o: side (+1 = the body trails to the character's left), R (degrees at full float), g, yaw, ex, free (pose of the free arm), up (head up, degrees), tight (0..1: pulls in and holds with a bent body)
function hold(s, c, n, P, o = {}) {
  const ch = s[n], g = o.g ?? 1, k = smooth(g), sd = ch.seed, side = o.side ?? 1, T = c.T, tight = o.tight ?? 0;
  const sway = k * (5 * sin(T * 0.9 + sd * 9) + 3 * sin(T * 1.7 + sd * 4)) * (1 - 0.7 * tight), R = (o.R ?? 65) * k * (1 - 0.35 * tight) + sway, out = Math.min(174, 92 + R), kick = k * 16 * sin(T * 2.1 + sd * 7);
  ch.group.visible = true; ch.group.position.set(P[0], 0, P[2]); ch.group.rotation.set(rad(k * 6 * sin(T * 0.6 + sd * 5)), rad(o.yaw ?? 0), rad(side * R), 'YXZ');
  const grip = [0, out, 0], free = o.free ?? [14 + 22 * k * sin(T * 1.3 + sd * 3), 24 + 46 * k + 12 * k * sin(T * 1.1 + sd), 0];
  ch.pose({ legL: kick, legR: -kick * 0.8 + 8 * k, torso: [0, 0, 0], head: [(o.up ?? 4) * k, 0, side * 0.45 * R], armR: side > 0 ? grip : free, armL: side > 0 ? free : grip });
  ch.expr({ eyes: 'open', brows: 'raised', mouth: 'smile', ...(o.ex || {}) });
  grab(s, ch, P, side > 0 ? 'R' : 'L');
  if (g < 0.25) ch.group.position.y = lerp(0, ch.group.position.y, sat(g * 4));
  return ch;
}
// Somebody floats on a rope like a balloon.  A = [x, y, z] where the rope is tied.
// o: len, lean (degrees from straight up), dir (which way it leans: 0 = +z, 90 = +x), g, yaw, ex, ground [x, z] (where they stand when gravity is on), limp (0..1: less waving)
function tie(s, c, n, A, o = {}) {
  const ch = s[n], g = smooth(o.g ?? 1), sd = ch.seed, T = c.T, L = o.len ?? 1.6;
  const a = rad((o.lean ?? 22) + 6 * sin(T * 0.7 + sd * 8)), d = rad((o.dir ?? 90) + 12 * sin(T * 0.45 + sd * 5));
  const top = [A[0] + L * sin(a) * sin(d), A[1] + L * cos(a) + 0.05 * sin(T * 1.6 + sd * 3), A[2] + L * sin(a) * cos(d)];
  const gx = o.ground ?? [A[0] + 0.55 * sin(d), A[2] + 0.55 * cos(d)], P = mix3([gx[0], ch.height * 0.5, gx[1]], top, g);
  fl(s, n, P, (o.yaw ?? 0) + g * 14 * sin(T * 0.5 + sd * 6), g * 8 * sin(T * 0.8 + sd), -g * (a * 180 / PI) * 0.7 * sin(d));
  const w = g * sin(T * 2.3 + sd * 7) * (1 - (o.limp ?? 0));
  ch.pose({ armL: [10 * w, 14 + 70 * g + 14 * w, 0], armR: [-10 * w, 14 + 70 * g - 14 * w, 0], legL: 22 * w, legR: -22 * w, head: [(o.up ?? 0) * g, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', ...(o.ex || {}) });
  if (g > 0.03) rope(s, A, [P[0], P[1] - 0.03, P[2]]);
  return ch;
}
// a thing that floats: rest = [x, y, z] where it lies when gravity is on, up = how much higher it hangs at g = 1; it tumbles slowly
function afloat(s, c, o, rest, up, g, sd = 0, sc = 1, ry = 0) {
  const k = smooth(g), T = c.T;
  return show(o, [rest[0] + k * 0.3 * sin(T * 0.3 + sd * 5), rest[1] + k * (up + 0.18 * sin(T * 0.8 + sd * 9)), rest[2] + k * 0.3 * cos(T * 0.27 + sd * 3)], [k * (0.5 * sin(T * 0.5 + sd * 7) + 0.4), ry + k * T * (0.25 + 0.3 * hash(sd * 9 + 1)), k * 0.6 * sin(T * 0.4 + sd * 2)], sc);
}
function dogAt(s, c, p, heading, o = {}) {
  const d = s.lib.DogRoot; life.dog(s.lib, c.T, { at: p, heading, excited: o.excited ?? 0.9, dist: o.paddle ? c.T * 0.45 : null, sit: o.sit ?? 0 });
  d.visible = true; d.rotation.x = o.rx ?? 0; d.rotation.z = o.rz ?? 0; d.scale.setScalar(o.sc ?? 1.15); return d;
}
// the water leaves the fountain in blobs
function blobs(s, c, g) {
  if (g < 0.05) return;
  s.blobs.forEach((o, i) => { const ph = (c.T * 0.16 + hash(i + 2)) % 1, r = 0.25 + 1.0 * hash(i * 3 + 1), a = hash(i * 7 + 5) * 2 * PI;
    show(o, [r * cos(a) * (0.5 + ph), 1.6 + ph * 6, -10 + r * sin(a) * (0.5 + ph)], [0, 0, 0], smooth(g) * (0.7 + 0.9 * hash(i)) * (1 + 0.14 * sin(c.T * 5 + i))); o.scale.y *= 1 + 0.2 * sin(c.T * 4 + i * 2); });
}

// ---- the family at their lamp post
// Max on the lamp post like a koala.  o: up / turn (head), ex, reach (0..1: one arm up)
function maxOn(s, c, g = 1, o = {}) {
  const k = smooth(g), ch = put(s, 'kid', LP[0] - 0.17, LP[1] - 0.2, 0, MAXY * k + 0.012 * k * sin(c.T * 3.1)), r = o.reach ?? 0;
  ch.pose({ armL: [80, -26, 0], armR: [lerp(80, 172, r), lerp(-26, 6, r), 0], legL: 58 * k, legR: 58 * k, head: [o.up ?? 0, o.turn ?? 0, 16], torso: [5, 0, 0], auto: { idle: 0.3 } }).expr({ eyes: 'closed', brows: 'worried', mouth: 'teeth', ...(o.ex || {}) });
  if (k > 0.05) rope(s, [RING[0] - 0.05, RING[1], RING[2]], [LP[0] - 0.08, MAXY * k + 0.42, LP[1] - 0.1]);
  return ch;
}
const poppyTied = (s, c, g = 1, o = {}) => tie(s, c, 'girl', RING, { len: 1.75, lean: 27, dir: 82, g, ground: [0.95, -4.95], ...o });
// o: g, max / poppy / mum / gran (options or false), friend (the neighbour's boy on a second rope)
function family(s, c, o = {}) {
  const g = o.g ?? 1; show(s.lib.TetherRing, [LP[0], RING[1], LP[1]]);
  if (o.max !== false) maxOn(s, c, g, o.max || {});
  if (o.poppy !== false) poppyTied(s, c, g, o.poppy || {});
  if (o.mum !== false) hold(s, c, 'mum', [LP[0] - 0.05, 1.35, LP[1]], { side: -1, R: 112, g, free: [10, 12, 0], ...(o.mum || {}) });
  if (o.gran !== false) hold(s, c, 'grandma', [LP[0] + 0.05, 0.8, LP[1] + 0.02], { side: 1, R: 100, g, ex: { eyes: 'happy', mouth: 'smile' }, ...(o.gran || {}) });
  if (o.friend) tie(s, c, 'kid_backpack', RING, { len: 2.5, lean: 15, dir: 250, g });
}

// ---- the town on the square: who holds on to what
const SQ = {
  builder: { k: 'hold', P: [-1.75, 0.62, -8.35], side: 1, R: 150, yaw: 10 }, jogger: { k: 'hold', P: [1.75, 0.62, -8.35], side: -1, R: 118, yaw: -10 },
  boss: { k: 'tie', A: [0.25, 0.62, -7.65], len: 1.45, lean: 10, dir: 200 },
  grandpa: { k: 'hold', P: [3.35, 0.98, -6.75], side: -1, R: 105, yaw: -20 },
  baker: { k: 'tie', A: [-3.6, 0.55, -7.0], len: 1.7, lean: 20, dir: -40 }, teen: { k: 'tie', A: [-3.6, 0.55, -7.8], len: 2.8, lean: 13, dir: 200 },
  officer: { k: 'hold', P: [-6.6, 1.5, -6.4], side: 1, R: 110, yaw: 25 },
  florist: { k: 'hold', P: [6.6, 1.2, -6.4], side: -1, R: 100, yaw: -90 }, postie: { k: 'hold', P: [6.6, 2.3, -6.4], side: 1, R: 112, yaw: -90 },
  fishmonger: { k: 'tie', A: [4.3, 1.0, -12.2], len: 1.6, lean: 20, dir: -90 }, artist: { k: 'tie', A: [0.7, 0.62, -12.3], len: 1.9, lean: 14, dir: 40 },
  dad: { k: 'hold', P: [-4, 1.4, -13.4], side: 1, R: 112, yaw: 15 }, kid_afro: { k: 'tie', A: 'dad', len: 1.3, lean: 16, dir: 70 },
  pickle: { k: 'hold', P: [4, 7.0, -13.4], side: -1, R: 108, yaw: -15 }, kid_backpack: { k: 'tie', A: [4, 0.9, -13.4], len: 2.3, lean: 12, dir: 20 },
};
// o: skip [names], up (everybody looks up, degrees), tight, ex, each(ch, name)
function square(s, c, g = 1, o = {}) {
  for (const [n, d] of Object.entries(SQ)) {
    if (o.skip?.includes(n)) continue; let ch;
    const ex = o.ex ? { ex: o.ex } : {};
    if (d.k === 'hold') ch = hold(s, c, n, d.P, { ...d, g, up: o.up, tight: o.tight, ...ex });
    else ch = tie(s, c, n, d.A === 'dad' ? (s.dad.group.visible ? mid(s, s.dad) : [-4, 1.4, -13.4]) : d.A, { ...d, g, up: o.up, limp: o.tight, ...ex });
    if (n === 'boss' && !o.tight) {                                        // he reads his paper, like every day
      ch.pose({ armL: [72, -6, 0], armR: [72, -6, 0], head: [-16, 0, 0], legL: 6, legR: -4 }).expr({ eyes: 'open', brows: 'flat', mouth: 'flat' });
      const a = handPos(s, ch, 'L'), b = handPos(s, ch, 'R'); show(s.lib.Newspaper, [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.04, (a.z + b.z) / 2], [1.25, ch.group.rotation.y, 0], 1.7);
    }
    o.each?.(ch, n);
  }
}
// the things nobody held on to
const SKY = [['hat1', [3.2, 1.3, -6.9], 2.7], ['hat2', [-1.2, 0.02, -5.9], 4.2], ['Ball', [-0.9, 0.12, -6.3], 2.3], ['Skateboard', [1.5, 0.03, -5.6], 1.5], ['TrafficCone', [-2.7, 0, -5.4], 3.3], ['ShoppingBag', [-4.4, 0, -8.6], 2.5], ['bike1', [2.3, 0, -4.9], 4.6, 1.2],
  ['KiteRoot', [-2.8, 6.2, -12], 2.5], ['BalloonsRoot', [2.4, 3.2, -8.8], 5]];
function sky(s, c, g, o = {}) {
  SKY.forEach(([k, rest, up, ry = 0], i) => { if (!o.skip?.includes(k)) afloat(s, c, s.thing[k], rest, up, g, i + 1, k.startsWith('hat') ? 1.3 : 1, ry); });
  s.apples.forEach((a, i) => afloat(s, c, a, [4.35 + 0.16 * (i % 3), 1.08, -13.5 + 0.14 * i], 0.6 + 2.6 * hash(i + 3), g, i + 20));
  blobs(s, c, g);
}
// what is in the mayor's net.  [key, x, z (from the centre of the net), dy, rotation, scale, day (0 = from other days, 1 = lands today)]
const LOOT = [['Car', 2.05, -1.25, -0.12, [0.07, 1.25, -0.06], 1, 0], ['bike0', -2.3, 1.2, 0.3, [0, 0.7, 1.4], 1, 0], ['hat0', -0.9, 2.1, 0.03, [0.3, 0, 0.2], 1.3, 0], ['Suitcase', -2.6, -1.3, 0.12, [1.4, 0.4, 0], 1.2, 0], ['Crate', -1.0, -2.1, 0.02, [0.1, 0.5, 0.1], 1.2, 0],
  ['bike1', -0.9, -0.4, 0.5, [0, 2.2, 1.3], 1, 1], ['hat1', 0.7, 1.7, 0.05, [0.2, 1, -0.3], 1.3, 1], ['hat2', 1.5, 0.3, 0.45, [0.1, 2, 0], 1.3, 1], ['Ball', -0.2, 1.6, 0.14, [0, 0, 0], 1.3, 1], ['TrafficCone', -1.6, 0.4, 0.3, [1.2, 0.4, 0.5], 1, 1],
  ['Trolley', 0.6, -1.6, 0.25, [0.9, 1.9, 0.3], 1, 1], ['ShoppingBag', 2.4, 1.6, 0.05, [0.2, 0.7, 0.9], 1.2, 1], ['Skateboard', -2.9, 0.2, 0.08, [0.1, 1.1, 0], 1, 1], ['hat3', -1.5, 1.4, 0.05, [-0.2, 0.3, 0.2], 1.3, 1]];
const inNet = (x, z, dy = 0) => [NC[0] + x, RIM + sag(x, z) + dy, NC[1] + z];
// the way out when the net tips: u = seconds since the front edge dropped; from its place in the net over the front edge down to the pile
function spill(P0, x, u, i) {
  const p = sat((u - 0.12 - 0.07 * (i % 6)) / 0.95), E = [x * 0.85, 3.5, -15.1], G = [x * 0.75 + (hash(i * 3 + 1) - 0.5) * 0.8, 0.12 + 0.3 * hash(i * 5 + 2), -13.9 + (hash(i * 7 + 4) - 0.5) * 1.1];
  if (p < 0.55) return [mix3(P0, E, easeIn(p / 0.55)), p];
  const q = (p - 0.55) / 0.45; return [[lerp(E[0], G[0], q), lerp(E[1], G[1], q * q) + (p >= 1 ? 0 : 0), lerp(E[2], G[2], q)], p];
}
// o: day (0 = only the old loot, 1 = today's things too), rain (seconds since today's things started to fall), tip (seconds since the net tipped), bounce (seconds since something heavy landed)
function loot(s, c, o = {}) {
  const tip = o.tip ?? -1, L = s.lib;
  if (tip >= 0) { L.NetTipPivot.rotation.x = 0.72 * (1 - Math.exp(-tip * 6) * cos(tip * 9)); L.NetKnotFR.visible = false; L.NetKnotFL.visible = tip < 0.1; }
  if (o.knot === false) L.NetKnotFR.visible = false;
  if (o.bounce != null && o.bounce >= 0) L.NetMesh.scale.y = 1 + 0.3 * Math.exp(-o.bounce * 4) * cos(o.bounce * 13);
  LOOT.forEach(([k, x, z, dy, r, sc, day], i) => {
    if (o.skip?.includes(k) || day > (o.day ?? 0)) return; let P = inNet(x, z, dy), rot = r;
    if (day && o.rain != null) { const u = o.rain - 0.16 * (i - 5); if (u < 0) return; const f = sat(u / 0.55); P = [P[0], P[1] + 9 * (1 - f * f) + (f >= 1 ? 0.25 * Math.exp(-(u - 0.55) * 6) * Math.abs(sin((u - 0.55) * 11)) : 0), P[2]]; rot = [r[0] + (1 - f) * 3, r[1], r[2] + (1 - f) * 2]; }
    if (tip >= 0) { const [Q, p] = spill(P, x, tip, i); P = Q; rot = k === 'Car' ? [r[0] * (1 - p), r[1], r[2] * (1 - p)] : [r[0] + p * 2.5, r[1], r[2] + p * 1.5]; if (k === 'Car' && p >= 1) P[1] = -0.15; }
    show(s.thing[k], P, rot, sc);
  });
}
// the mayor on the ground in his iron boots.  o: f (facing), up (looks up), pose, ex
function mayorStand(s, c, p, o = {}) {
  const ch = put(s, 'mayor', p[0], p[1], o.f ?? 0); life.idle(ch, c.T, { mood: 'happy' });
  ch.pose({ armL: [-14, 12, 0], armR: [-14, 12, 0], torso: [-6, 0, 0], head: [o.up ?? 6, 0, 0], legL: 0, legR: 0, ...(o.pose || {}) }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', ...(o.ex || {}) });
  return ch;
}
// the whole town at noon.  o: fam / sq / sk (options or false), day (loot)
function world(s, c, g, o = {}) {
  if (o.fam !== false) family(s, c, { g, ...(o.fam || {}) });
  if (o.sq !== false) square(s, c, g, o.sq || {});
  if (o.sk !== false) sky(s, c, g, o.sk || {});
  loot(s, c, { day: o.day ?? 0, ...(o.loot || {}) });
}
// The postie sneezes (the plant): u = seconds since the sneeze; before it his head goes back twice
function sneeze(s, c, u, wind) {
  const d = SQ.postie, ah = Math.max(sin(sat(wind[0]) * PI), sin(sat(wind[1]) * PI));
  if (u < 0) { const ch = hold(s, c, 'postie', d.P, { ...d, up: 6 + 26 * ah, ex: { eyes: ah > 0.3 ? 'closed' : 'wide', brows: 'worried', mouth: ah > 0.3 ? 'o' : 'flat' }, free: [20 + 90 * ah, 30, 0] }); return ch; }
  const k = 1 - Math.exp(-u * 1.3), P = [d.P[0] + 0.6 + 7 * k, d.P[1] + 0.9 + 7 * k, d.P[2] - 0.2 - 1.5 * k];
  const ch = fl(s, 'postie', P, -90, -70, u * 500); ch.pose({ armL: [150, 30, 0], armR: [150, 30, 0], legL: 30, legR: -30, head: [-20, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' });
  s.letters.forEach((o, i) => { const a = hash(i + 1) * 6.28, r = 0.3 + u * (0.5 + hash(i * 3)); show(o, [d.P[0] + 0.5 + r * cos(a) * 0.6 + u * 1.5 * hash(i + 9), d.P[1] + 0.8 + r * sin(a) * 0.5 + 0.3 * u, d.P[2] + 0.3 * sin(a * 3) + 0.2 * i - 0.6], [u * 3 + i, i, u * 2 + a]); });
  s.puff.forEach((o, i) => show(o, [d.P[0] - 0.1 - u * (1.5 + i * 0.4), d.P[1] + 1.0 + 0.1 * sin(i * 2), d.P[2] + 0.12 * cos(i * 3)], [0, 0, 0], sat(1 - u * 1.6) * (0.6 + 0.3 * i) + 0.001));
  return ch;
}
// Poppy loose in the air.  P = middle of her body; o: yaw, pitch, roll, fear (0..1), reach
function poppyAir(s, c, P, o = {}) {
  const T = c.T, f = o.fear ?? 1, ch = fl(s, 'girl', [P[0], P[1] + 0.05 * sin(T * 1.4), P[2]], o.yaw ?? 0, (o.pitch ?? 0) + 6 * sin(T * 0.9), (o.roll ?? 0) + 8 * sin(T * 0.7));
  const w = sin(T * (3 + 6 * f));
  ch.pose({ armL: [20 + 30 * f + 26 * w * f, 50 + 30 * f, 0], armR: [20 + 30 * f - 26 * w * f, 50 + 30 * f, 0], legL: 26 * w * f, legR: -26 * w * f, head: [0, 0, 0], ...(o.pose || {}) })
    .expr(f > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'o' } : { eyes: 'wide', brows: 'raised', mouth: 'o' }); if (o.ex) ch.expr(o.ex);
  if (o.rope !== false) { const m = mid(s, ch); rope(s, m, [m[0] + 0.12 * sin(T * 1.1), m[1] - 1.15, m[2] + 0.1 * cos(T * 0.9)]); }
  return ch;
}
// Max and Poppy holding on to each other in the air.  P = the point between them; yaw = which way they face; o: swim, ex, exG, spin, tuck (Max behind her)
function pair(s, c, P, yaw = 0, o = {}) {
  const T = c.T, r = rad(yaw), bob = 0.05 * sin(T * 1.3), at = (dx, dy, dz) => [P[0] + dx * cos(r) + dz * sin(r), P[1] + dy + bob, P[2] - dx * sin(r) + dz * cos(r)];
  const sw = o.swim ?? 0, st = T * 7, roll = o.roll ?? 0;
  const m = fl(s, 'kid', at(o.tuck ? 0.02 : -0.27, o.tuck ? 0.08 : 0, o.tuck ? -0.2 : 0), yaw + (o.tuck ? 0 : 14), 50 * sw + 5 * sin(T * 0.8), roll + 5 * sin(T * 0.6));
  m.pose(sw > 0.5 ? { armL: [95 + 80 * sin(st), 12, 0], armR: [95 - 80 * sin(st), 12, 0], legL: 26 * sin(st * 2), legR: -26 * sin(st * 2), head: [30, 0, 0] } : { armL: [62, -24, 0], armR: [34, 16, 0], legL: 10 * sin(T * 2), legR: -10 * sin(T * 2), head: [0, o.tuck ? 0 : -22, 0] })
    .expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', ...(o.ex || {}) });
  const p = fl(s, 'girl', at(o.tuck ? 0 : 0.25, o.tuck ? -0.04 : -0.03, o.tuck ? 0.06 : 0), yaw - (o.tuck ? 0 : 14), 50 * sw + 5 * sin(T * 0.9 + 1), roll - 5 * sin(T * 0.7));
  p.pose(sw > 0.5 ? { armL: [95 - 80 * sin(st + 1), 12, 0], armR: [95 + 80 * sin(st + 1), 12, 0], legL: -26 * sin(st * 2 + 1), legR: 26 * sin(st * 2 + 1), head: [30, 0, 0] } : { armL: [34, 16, 0], armR: [62, -24, 0], legL: -10 * sin(T * 2.2), legR: 10 * sin(T * 2.2), head: [0, o.tuck ? 0 : 22, 0] })
    .expr({ eyes: 'wide', brows: 'worried', mouth: 'o', ...(o.exG || {}) });
  return [m, p];
}
// the two in the net.  o: peek (0..1: they crawl to the front edge and look down), ex, exG
function kidsInNet(s, c, o = {}) {
  const k = smooth(o.peek ?? 0), pr = smooth(o.prop ?? 0), pp = lerp(82, 48, pr), ll = -44 * pr, T = c.T, a = mix3(inNet(-0.35, 0.5, 0.42), [-0.45, RIM - 0.12 + 0.3 * pr, NC[1] + 2.72], k), gq = o.gp ?? [0.35, RIM - 0.12, NC[1] + 2.74], b = mix3(inNet(0.45, 0.6, 0.38), [gq[0], gq[1] + 0.3 * pr, gq[2]], k);
  const ar = lerp(150, 62, pr), hd = lerp(44, 12, pr); const m = fl(s, 'kid', a, lerp(10, 0, k), lerp(-52, pp, k), 0); m.pose({ armL: [lerp(40, ar, k), 20, 0], armR: [lerp(40, ar, k), 20, 0], legL: lerp(70, 6 + ll, k), legR: lerp(60, -4 + ll, k), head: [lerp(10, hd, k), 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', ...(o.ex || {}) });
  const p = fl(s, 'girl', b, lerp(-12, o.gyaw ?? 0, k), lerp(-52, pp, k), 0); p.pose({ armL: [lerp(40, ar, k), 20, 0], armR: [lerp(40, ar, k), 20, 0], legL: lerp(64, 4 + ll + 20 * (1 - pr) * sin(T * 3), k), legR: lerp(72, 4 + ll - 20 * (1 - pr) * sin(T * 3), k), head: [lerp(10, hd, k), 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', ...(o.exG || {}) });
  return [m, p];
}
// people on the ground under the net when gravity is back (the endings)
const GROUND = { grandpa: [-4.6, -14.6, 70], dad: [-5.3, -13.4, 80], kid_afro: [-4.4, -12.9, 95], mum: [-3.9, -13.9, 75], baker: [-5.6, -15.4, 70], pickle: [3.4, -14.9, -70], florist: [3.9, -15.9, -75], builder: [3.5, -13.7, -85], teen: [-5.9, -12.6, 100], officer: [4.3, -16.9, -70] };
function ground(s, c, o = {}) {
  for (const [n, [x, z, f]] of Object.entries(GROUND)) { if (o.skip?.includes(n)) continue; const ch = put(s, n, x, z, f); life.idle(ch, c.T, { mood: o.mood ?? 'calm' }); life.lookAt(ch, o.look ?? [0, 6.5, NC[1]], 0.9); ch.expr({ eyes: 'open', brows: 'raised', mouth: 'flat', ...(o.ex || {}) }); if (o.re) life.react(ch, c.t, o.re[0] + 0.5 * ch.seed, o.re[1], { stay: true, ...(o.re[2] || {}) }); }
}

export const beats = [
  // 1 ─ HOOK: noon, and the whole town leaves the ground
  { id: 'hook', line: 'L01', clock: '12:00', music: 'float', pad: [0.06, 0.3], cutAt: ['w:every-0.08', 'w:for-0.08'], wide: true,
    shots: [FAM, { pos: [2.3, 1.6, -5.1], look: [0.3, 1.95, -7.9], fov: 44 }, { pos: [5.6, 11, 1.6], look: [0, 2.4, -10], fov: 52 }],
    sfx: [{ at: 0, name: 'shimmer', gain: 0.5 }, { at: 0.12, name: 'boing', gain: 0.45 }, { at: 'w:noon', name: 'ding', gain: 0.5 }, { at: 'w:every-0.08', name: 'pop', gain: 0.5 }, { at: 'w:for-0.08', name: 'whoosh', gain: 0.45 }],
    act(s, c) { world(s, c, lerp(0.42, 1, smooth(c.t / 1.4)), { fam: { friend: true }, sq: { skip: ['kid_backpack'] } }); } },
  // 2 ─ 11:59: everybody grabs something
  { id: 'grab', line: 'L02', clock: [[0, '11:59'], ['w:something+0.8', '12:00']], fountain: 1, pad: [0.1, 0.9], cutAt: ['w:something+0.45'], sharp: true,
    shots: [{ pos: [2.9, 1.35, -3.4], look: [1.5, 0.95, -8.2], fov: 56 }, TOWER],
    sfx: [...[0.1, 0.32, 0.54, 0.76, 0.98, 1.2, 1.42].map(at => ({ at, name: 'step', gain: 0.55 })), { at: 'w:grabs', name: 'thud', gain: 0.5 }, { at: 'w:grabs+0.16', name: 'thud', gain: 0.45 }, { at: 'w:something', name: 'thud', gain: 0.4 },
      { at: 'w:something+0.5', name: 'tick', gain: 0.8 }, { at: 'w:something+0.8', name: 'tick', gain: 0.9 }, { at: 'w:something+0.85', name: 'ding', gain: 0.8 }, { at: 'w:something+1.1', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      const t = c.t, t12 = W(c, 'w:something+0.8'), g = 0.5 * smooth(seg(t, t12 + 0.1, t12 + 0.7));
      // three of them run to the fountain and grab the rim
      [['builder', [-5.6, -5.2], 0.0], ['jogger', [6.4, -4.2], 0.15], ['grandpa', [6.9, -4.6], 0.35]].forEach(([n, from, t0]) => {
        const d = SQ[n]; hold(s, c, n, d.P, { ...d, g, ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth' } }); const ch = s[n], end = [ch.group.position.x, ch.group.position.z], path = [from, end], tot = life.pathLength(path), dist = life.travel(t, t0 - 0.9, 3.4, { accel: 0.4, stopAt: tot });
        if (dist < tot - 0.03) { life.walk(ch, path, dist, c.T, { gait: 'run' }); ch.expr({ eyes: 'wide', brows: 'worried', mouth: 'o' }); }
      });
      const bs = tie(s, c, 'boss', SQ.boss.A, { ...SQ.boss, g }); bs.pose({ armL: [72, -6, 0], armR: [72, -6, 0], head: [-16, 0, 0] }).expr({ eyes: 'open', brows: 'flat', mouth: 'flat' });
      { const a = handPos(s, bs, 'L'), b = handPos(s, bs, 'R'); show(s.lib.Newspaper, [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.04, (a.z + b.z) / 2], [1.25, bs.group.rotation.y, 0], 1.7); rope(s, SQ.boss.A, mid(s, bs)); }
      tie(s, c, 'baker', SQ.baker.A, { ...SQ.baker, g }); rope(s, SQ.baker.A, mid(s, s.baker));
      sky(s, c, g, { skip: ['KiteRoot', 'BalloonsRoot', 'bike1'] }); loot(s, c, {});
    } },
  // 3 ─ moms tie their kids to lamp posts
  { id: 'moms', line: 'L03', clock: '12:00', pad: [0.1, 0.25], cutAt: ['w:to-0.05'],
    shots: [{ pos: [-1.5, 0.95, -2.5], look: [0.2, 1.75, -5.4], fov: 54 }, { pos: [2.1, 2.5, -2.5], look: [0.75, 2.85, -5.3], fov: 40 }],
    sfx: [{ at: 0.2, name: 'creak', gain: 0.35 }, { at: 'w:kids', name: 'boing', gain: 0.35 }, { at: 'w:lamp', name: 'plink', note: 2, gain: 0.4 }],
    act(s, c) {
      family(s, c, { friend: true, gran: false, max: { ex: { eyes: 'closed' } }, mum: { free: [58, -30, 0], ex: { eyes: 'open', brows: 'flat', mouth: 'smile' } }, poppy: { ex: { eyes: 'happy', mouth: 'open' } } });
      sky(s, c, 1); loot(s, c, {});
    } },
  // 4 ─ dogs get walked like balloons
  { id: 'dogs', line: 'L04', pad: [0.1, 0.3], cutAt: ['w:like+0.1'],
    shots: [{ pos: [1.5, 1.2, -3.9], look: [3.2, 2.0, -6.9], fov: 52 }, { pos: [2.5, 3.0, -5.0], look: [3.5, 3.05, -6.9], fov: 36 }],
    sfx: [{ at: 0.15, name: 'squeak', gain: 0.4 }, { at: 'w:walked', name: 'squeak', gain: 0.35 }, { at: 'w:balloons', name: 'boing', gain: 0.4 }, { at: 'w:balloons+0.4', name: 'squeak', gain: 0.4 }],
    act(s, c) {
      const d = SQ.grandpa, gp = hold(s, c, 'grandpa', d.P, { ...d, free: [0, 158, 0], ex: { eyes: 'happy', mouth: 'smile' } }), dp = [3.55 + 0.1 * sin(c.T * 0.9), 3.05 + 0.08 * sin(c.T * 1.5), -6.95];
      const dg = dogAt(s, c, dp, -60 + 10 * sin(c.T * 0.7), { paddle: true, rz: 0.12 * sin(c.T * 1.1), rx: 0.1 }); dg.updateWorldMatrix(true, false); rope(s, handPos(s, gp, 'L').toArray(), dg.localToWorld(new s.T3.Vector3(0, 0.2, 0)).toArray(), 0.7);
      square(s, c, 1, { skip: ['grandpa'] }); sky(s, c, 1, { skip: ['hat1'] }); loot(s, c, {});
    } },
  // 5 ─ nobody orders soup for lunch
  { id: 'soup', line: 'L05', pad: [0.1, 0.45], cutAt: ['w:for-0.05'],
    shots: [{ pos: [-1.8, 1.1, -6.2], look: [-3.45, 1.0, -7.3], fov: 46 }, { pos: [-2.5, 1.2, -6.85], look: [-3.45, 1.2, -7.3], fov: 36 }],
    sfx: [{ at: 0.2, name: 'gurgle', gain: 0.5 }, { at: 'w:soup', name: 'plink', note: 1, gain: 0.4 }, { at: 'w:lunch+0.25', name: 'squish', gain: 0.9 }, { at: 'w:lunch+0.3', name: 'wah', gain: 0.4 }],
    act(s, c) {
      const t = c.t, hit = W(c, 'w:lunch+0.25'), ch = put(s, 'artist', -3.62, -7.3, 90, 0.02).sit(); rope(s, [-3.5, 0.78, -7.95], [-3.5, 0.78, -6.65]);
      const rise = smooth(seg(t, 0.15, 1.1)), splat = smooth(seg(t, hit - 0.22, hit)), hp = ch.headPos().toArray();
      ch.pose({ armL: [62, -4, 0], armR: [lerp(40, 96, rise), 4, 0], torso: [-4 - 6 * splat, 0, 0], head: [lerp(-10, 12, rise), 0, 0] }).expr(t > hit ? { eyes: 'closed', brows: 'worried', mouth: 'flat' } : { eyes: 'wide', brows: 'worried', mouth: 'o', look: [0, lerp(-0.6, 0.5, rise)] });
      const bw = handPos(s, ch, 'L'); show(s.lib.SoupBowl, [bw.x + 0.02, bw.y - 0.02, bw.z]);
      const from = [bw.x + 0.02, bw.y + 0.1, bw.z], hov = [hp[0] + 0.42, hp[1] + 0.08 + 0.03 * sin(c.T * 3), hp[2]], face = [hp[0] + 0.17, hp[1] - 0.02, hp[2]], P = splat > 0 ? mix3(hov, face, splat) : mix3(from, hov, rise);
      const b = show(s.lib.SoupBlob, P, [0, c.T * 0.8, 0], lerp(0.5, 1, rise)); b.scale.set(b.scale.x * (t > hit ? 0.35 : 1 + 0.12 * sin(c.T * 6)), b.scale.y * (t > hit ? 1.5 : 1 - 0.12 * sin(c.T * 6)), b.scale.z * (t > hit ? 1.5 : 1));
      square(s, c, 1, { skip: ['artist', 'baker', 'teen'] }); sky(s, c, 1);
    } },
  // 6 ─ and you never, ever sneeze (the plant)
  { id: 'sneeze', line: 'L06', pad: [0.1, 1.0], cutAt: ['w:sneeze+0.3'], wide: true,
    shots: [{ pos: [3.3, 2.3, -6.1], look: [6.6, 3.0, -6.3], fov: 44 }, { pos: [1.2, 1.5, -5.2], look: [8, 5.6, -6.7], fov: 56, shake: 0.6 }],
    sfx: [{ at: 'w:never', name: 'squeak', gain: 0.45 }, { at: 'w:ever', name: 'squeak', gain: 0.55 }, { at: 'w:sneeze+0.3', name: 'pop', gain: 1 }, { at: 'w:sneeze+0.31', name: 'whoosh', gain: 1 }, { at: 'w:sneeze+0.45', name: 'slide', gain: 0.5 }, { at: 'w:sneeze+1.1', name: 'crash', gain: 0.4 }],
    act(s, c) {
      const t = c.t, go = W(c, 'w:sneeze+0.3');
      sneeze(s, c, t - go, [(t - c.w('never')) / 0.7, (t - c.w('ever')) / 0.45]);
      const f = SQ.florist; hold(s, c, 'florist', f.P, { ...f, ex: t > go ? { eyes: 'shock', mouth: 'o' } : { eyes: 'open', mouth: 'smile' }, up: t > go ? 30 : 4 });
      square(s, c, 1, { skip: ['postie', 'florist'] }); sky(s, c, 1); loot(s, c, {});
    } },
  // 7 ─ the mayor never holds on: iron boots
  { id: 'boots', line: 'L07', pad: [0.1, 0.25], cutAt: ['w:has-0.5'],
    shots: [{ pos: [-2.5, 1.3, -3.5], look: [-2.7, 1.25, -6.6], fov: 56 }, { pos: [1.6, 0.25, -6.3], look: [-1.5, 0.38, -6.6], fov: 46 }],
    sfx: [...[0.25, 0.68, 1.11, 1.54, 1.97, 2.4, 2.83, 3.26, 3.69].flatMap(at => [{ at, name: 'thud', gain: at > 1.8 ? 0.85 : 0.6 }, { at: at + 0.03, name: 'click', gain: at > 1.8 ? 0.7 : 0.45 }])],
    act(s, c) {
      const ch = put(s, 'mayor', 0, 0); life.walk(ch, [[-6.5, -6.6], [3, -6.6]], life.travel(c.t, -2.9, 1.0, { accel: 0.2 }), c.T, { gait: 'walk', carry: 'both' });
      ch.pose({ armL: [-22, 6, 0], armR: [-22, 6, 0], head: [10, -14, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      square(s, c, 1, { each: (p, n) => { if (['builder', 'jogger'].includes(n)) p.expr({ eyes: 'open', brows: 'angry', mouth: 'flat' }); } }); sky(s, c, 1); loot(s, c, {});
    } },
  // 8 ─ and a giant net
  { id: 'net', line: 'L08', pad: [0.1, 0.25], cutAt: ['w:for-0.05'], wide: true,
    shots: [NETLOW, { pos: [-1.9, 1.45, -9.9], look: [-2.5, 1.5, -13.2], fov: 50 }],
    sfx: [{ at: 'w:giant', name: 'sting', gain: 0.45 }, { at: 'w:net', name: 'creak', gain: 0.5 }, { at: 'w:everything', name: 'creak', gain: 0.35 }],
    act(s, c) {
      mayorStand(s, c, [-2.1, -12.75], { f: 8, up: 18, pose: { armR: [150, 20, 0] } });
      family(s, c, {}); square(s, c, 1); sky(s, c, 1); loot(s, c, {});
    } },
  // 9 ─ "Whatever lands in my net is mine!  That's the rule."
  { id: 'rule', line: 'L09', pad: [0.1, 0.3], cutAt: ['w:is-0.1', 'w:thats-0.25'],
    shots: [{ on: 'mayor', dist: 1.7, yaw: 14, pitch: -8, fov: 44 }, { on: 'mayor', dist: 1.15, yaw: -8, pitch: -12, fov: 44 }, SIGNCU],
    sfx: [{ at: 'w:mine', name: 'thud', gain: 0.6 }, { at: 'w:rule', name: 'knock', gain: 0.7 }, { at: 'w:rule+0.2', name: 'knock', gain: 0.6 }],
    act(s, c) {
      const t = c.t, pt = smooth(seg(t, c.w('my') - 0.2, c.w('my') + 0.1)) * (1 - smooth(seg(t, c.w('is'), c.w('mine')))), fist = life.spring(t - c.w('mine'), 12, 5) * (t < c.w('thats') ? 1 : 0);
      const ch = mayorStand(s, c, [-2.1, -12.75], { f: 8, up: 4 + 10 * pt, pose: { armR: [lerp(-14, 160, pt) + 96 * fist, 14, 0], armL: [-14 + 50 * fist, 12, 0], torso: [-6 + 9 * fist, 0, 0] }, ex: { eyes: 'open', brows: 'angry', mouth: 'grin' } });
      if (t > c.w('thats')) ch.pose({ armL: [0, 62 + 14 * sin(c.T * 13), 0], head: [0, 20, 0] });
      square(s, c, 1); sky(s, c, 1); loot(s, c, {});
    } },
  // 10 ─ bikes.  Hats.  Mister Pickle's car.
  { id: 'loot', line: 'L10', pad: [0.15, 0.4], cutAt: ['w:hats-0.1', 'w:mr-0.1'], wide: true,
    shots: [{ pos: [-3.3, 8.9, -12.9], look: [-2.3, 6.9, -15.2], fov: 38 }, { pos: [-0.3, 8.7, -12.6], look: [-0.9, 7.25, -14.4], fov: 34 }, { pos: [6.2, 7.6, -10.6], look: [3.0, 6.9, -15.6], fov: 50 }],
    sfx: [{ at: 'w:bikes', name: 'ding', gain: 0.6 }, { at: 'w:hats', name: 'pop', gain: 0.6 }, { at: 'w:car', name: 'sting', gain: 0.5 }, { at: 'w:car+0.3', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const p = SQ.pickle; square(s, c, 1, { skip: ['pickle'] });
      hold(s, c, 'pickle', p.P, { ...p, up: 34, free: [0, 150 + 8 * sin(c.T * 5), 0], ex: { eyes: 'wide', brows: 'worried', mouth: 'o', tears: true } });
      sky(s, c, 1); loot(s, c, {}); s.bikes[0].rotation.y += 0.2 * sin(c.T * 0.8);
    } },
  // 11 ─ at 12:05 gravity comes back, and everything drops
  { id: 'drop', line: 'L11', clock: [[0, '12:04'], ['w:gravity-0.05', '12:05']], pad: [0.1, 0.75], cutAt: ['w:and-0.1'], wide: true,
    shots: [{ pos: [4.6, 2.7, -2.5], look: [0.3, 1.9, -8.4], fov: 56 }, { pos: [2.5, 0.85, -5.0], look: [0.6, 1.1, -8.3], fov: 58, shake: 0.4 }],
    sfx: [{ at: 'w:twelve', name: 'tick', gain: 0.7 }, { at: 'w:gravity-0.05', name: 'ding', gain: 0.7 }, { at: 'w:gravity', name: 'powerdown', gain: 0.7 }, { at: 'w:drops+0.26', name: 'thud', gain: 1 }, { at: 'w:drops+0.31', name: 'thud', gain: 0.9 }, { at: 'w:drops+0.36', name: 'crash', gain: 0.55 },
      { at: 'w:drops+0.42', name: 'thud', gain: 0.8 }, { at: 'w:drops+0.5', name: 'squish', gain: 0.6 }, { at: 'w:drops+0.75', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const t = c.t, td = c.w('drops'), g = 1 - easeIn(seg(t, td, td + 0.3)), hang = t > c.w('gravity') && t < td, down = t > td + 0.3;
      square(s, c, g, { ex: down ? { eyes: 'closed', brows: 'worried', mouth: 'flat' } : hang ? { eyes: 'wide', brows: 'worried', mouth: 'teeth' } : null, tight: hang ? 0.6 : 0 });
      if (down) { const k = life.spring(t - td - 0.3, 14, 6); for (const n of ['builder', 'jogger', 'boss', 'baker']) s[n].pose({ squash: 1 - 0.25 * (1 - k) }); s.builder.pose({ torso: [50, 0, 0], head: [-30, 0, 0], armL: [80, 30, 0], armR: [80, 30, 0] }); }
      family(s, c, { g, max: { ex: { eyes: 'closed' } } }); sky(s, c, g); loot(s, c, {});
    } },
  // 12 ─ Grandma: wherever you are at five past, that's where you fall from
  { id: 'gran', line: 'L12', pad: [0.2, 0.6], cutAt: ['w:dear+0.42', 'w:fall-0.12'], fountain: 1,
    shots: [{ on: 'grandma', dist: 1.55, yaw: -44, pitch: 2, fov: 44 }, { pos: [-1.1, 1.3, -3.5], look: [0.55, 0.72, -5.1], fov: 44 }, { pos: [1.9, 0.7, -2.1], look: [0.5, 1.25, -5.0], fov: 58, shake: 0.3 }],
    sfx: [{ at: 'w:fall', name: 'slide', gain: 0.5 }, { at: 'w:from+0.26', name: 'crash', gain: 1 }, { at: 'w:from+0.3', name: 'thud', gain: 0.8 }],
    act(s, c) {
      const t = c.t, hit = W(c, 'w:from+0.26'), pt = smooth(seg(t, c.w('five') - 0.2, c.w('five') + 0.15)) * (1 - smooth(seg(t, c.w('thats') - 0.2, c.w('thats') + 0.2)));
      show(s.lib.TetherRing, [LP[0], RING[1], LP[1]]);
      const g = put(s, 'grandma', -0.75, -5.1, 78); life.idle(g, c.T, {}); g.pose({ armR: [lerp(10, 165, pt), 10, 0], head: [-4 + 10 * pt, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'smile' });
      const jump = t > hit ? ['jump', {}] : null;
      for (const [n, x, z, ex] of [['kid', 0.4, -5.35, { eyes: 'wide', brows: 'worried', mouth: 'flat' }], ['girl', 0.9, -4.9, { eyes: 'happy', brows: 'raised', mouth: 'grin' }]]) {
        const ch = put(s, n, x, z, -78); life.idle(ch, c.T, {}); life.lookAt(ch, t > c.w('thats') ? [1.3, lerp(6, 0.2, sat((t - c.w('fall')) / (hit - c.w('fall')))), -4.5] : [-0.75, 1.2, -5.1], 0.9); ch.expr(ex);
        if (jump) { life.react(ch, t, hit + 0.02, 'jump', {}); life.react(ch, t, hit + 0.05, 'gasp', { stay: true }); }
      }
      const m = put(s, 'mum', 1.75, -5.7, -60); life.idle(m, c.T, {}); life.lookAt(m, [-0.75, 1.2, -5.1], 0.8);
      // the flower pot that was still up there
      if (t < hit) show(s.pot, [1.3, lerp(11, 0.02, easeIn(seg(t, hit - 1.0, hit))), -4.45], [t * 2, 0, t * 1.4]);
      else s.shards.forEach((o, i) => { const u = t - hit, a = i * 0.9 + 0.4, r = 0.25 + 0.5 * hash(i + 1); show(o, [1.3 + cos(a) * r * sat(u * 4), Math.max(0.02, 0.5 * sin(sat(u * 2.6) * PI) * hash(i + 4)), -4.45 + sin(a) * r * sat(u * 4)], [i, i * 2 + u, i * 3]); });
      loot(s, c, {});
    } },
  // 13 ─ that's why Max has never let go
  { id: 'max', line: 'L13', clock: '12:00', pad: [0.1, 0.25], cutAt: ['w:not-0.12'],
    shots: [{ pos: [-0.9, 2.4, -4.0], look: [-0.2, 2.4, -5.6], fov: 38 }, FAM],
    sfx: [{ at: 0.05, name: 'ding', gain: 0.45 }, { at: 'w:never', name: 'creak', gain: 0.5 }, { at: 'w:not', name: 'squeak', gain: 0.4 }],
    act(s, c) {
      const peek = life.pulse(c.t - c.w('let'), 0.12, 0.35, 0.15);
      family(s, c, { mum: c.t < c.w('not') - 0.12 ? false : {}, max: { ex: peek > 0.5 ? { eyes: 'wide', look: [0.6, 0.6] } : { eyes: 'closed' } }, poppy: { ex: { eyes: 'happy', mouth: 'open' } } });
      square(s, c, 1); sky(s, c, 1); loot(s, c, {});
    } },
  // 14 ─ his little sister Poppy lets go of everything
  { id: 'poppy', line: 'L14', pad: [0.1, 0.4], cutAt: ['w:lets-0.1'],
    shots: [{ pos: [1.9, 2.6, -2.9], look: [0.78, 2.85, -5.3], fov: 38 }, { pos: [2.6, 1.7, -1.6], look: [0.95, 3.0, -5.4], fov: 50 }],
    sfx: [{ at: 'w:lets', name: 'pop', gain: 0.5 }, { at: 'w:go', name: 'plink', note: 0, gain: 0.45 }, { at: 'w:of', name: 'plink', note: 2, gain: 0.45 }, { at: 'w:everything', name: 'plink', note: 4, gain: 0.45 }, { at: 'w:everything+0.3', name: 'shimmer', gain: 0.4 }],
    act(s, c) {
      const t = c.t, t0 = c.w('lets'), rel = [t - t0, t - c.w('go') - 0.1, t - c.w('everything')];
      family(s, c, { gran: false, poppy: { ex: { eyes: 'happy', mouth: 'open' } } });
      const ch = s.girl; ch.pose({ armL: [60, 30, 0], armR: [60, 30, 0] }); const a = handPos(s, ch, 'L').toArray(), b = handPos(s, ch, 'R').toArray(), m = mid(s, ch);
      const drift = (o, from, u, dir, sc, sd) => show(o, u < 0 ? from : [from[0] + dir[0] * u, from[1] + 0.9 * u + 0.2 * u * u, from[2] + dir[1] * u], u < 0 ? [0, 0, 0] : [u * 1.3, u * sd, u * 0.9], sc);
      drift(s.lib.IceCream, [a[0], a[1], a[2] + 0.02], rel[0], [0.35, 0.1], 1.6, 2); drift(s.lib.Ball, [b[0], b[1], b[2] + 0.04], rel[1], [-0.3, 0.2], 1.1, 3); drift(s.lib.BalloonsRoot, [m[0] - 0.35, m[1] - 0.3, m[2] - 0.1], rel[2], [-0.1, -0.2], 1, 0.2);
      if (rel[2] > 0.1) ch.pose({ armR: [0, 160 + 14 * sin(c.T * 12), 0] });
      sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot'] }); loot(s, c, {});
    } },
  // 15 ─ and today, her knot came loose
  { id: 'knot', line: 'L15', clock: '12:01', music: 'tense', pad: [0.1, 0.6], cutAt: ['w:came+0.3'],
    shots: [{ pos: [0.62, 1.32, -4.65], look: [0.12, 1.2, -5.4], fov: 34 }, { pos: [1.9, 2.3, -1.8], look: [0.85, 3.3, -5.3], fov: 52 }],
    sfx: [{ at: 0.1, name: 'tick', gain: 0.6 }, { at: 'w:knot', name: 'creak', gain: 0.5 }, { at: 'w:came', name: 'pop', gain: 0.8 }, { at: 'w:came+0.1', name: 'slide', gain: 0.5 }, { at: 'w:loose+0.4', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const t = c.t, t0 = c.w('came'), u = Math.max(0, t - t0), k = smooth(u / (c.dur - t0));
      family(s, c, { poppy: false, gran: t < t0 + 0.3 ? false : {}, max: { ex: { eyes: 'closed' } } });
      const P = [0.78 + 0.1 * k, 2.77 + 1.15 * k, -5.3 - 0.25 * k], end = u > 0 ? [RING[0] + 0.25 * u, RING[1] + 0.7 * u + 0.5 * u * u, RING[2] + 0.05 * u] : [RING[0] + 0.012 * sin(t * 30) * sat(t0 - t < 0.5 ? 1 : 0.3), RING[1] + 0.01, RING[2]];
      const ch = poppyAir(s, c, P, { fear: 0.25 * sat(u - 0.6), roll: -16, rope: false, ex: u > 0.75 ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.8] } : { eyes: 'happy', brows: 'raised', mouth: 'open' } });
      const m = mid(s, ch), e2 = u > 0 ? mix3(end, [m[0] - 0.05, m[1] - 1.1, m[2]], sat(u * 1.4)) : end; rope(s, e2, m); show(s.knot, e2);
      square(s, c, 1); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot'] }); loot(s, c, {});
    } },
  // 16 ─ "Max?  Max!"
  { id: 'call', line: 'L16', pad: [0.15, 0.5], cutAt: [1.3], wide: true,
    shots: [{ pos: [3.4, 3.4, -2.6], look: [0.3, 3.6, -5.5], fov: 60 }, { pos: [-0.9, 2.0, -4.0], look: [-0.15, 2.6, -5.6], fov: 46 }],
    sfx: [{ at: 0.05, name: 'whoosh', gain: 0.35 }, { at: 1.3, name: 'sting', gain: 0.5 }],
    act(s, c) {
      const u = c.u, P = [0.75 - 0.15 * u, 4.2 + 1.9 * u, -5.4 - 0.5 * u];
      poppyAir(s, c, P, { pitch: 62, fear: 0.5 + 0.5 * u, pose: { armL: [150, 16, 0], armR: [150, 16, 0], head: [28, 0, 0] } });
      family(s, c, { poppy: false, max: { up: 38, reach: smooth(seg(c.t, 0.7, 1.4)), ex: { eyes: 'shock', brows: 'worried', mouth: 'o' } }, mum: { up: 40, ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, free: [0, 165, 0] }, gran: { up: 40, ex: { eyes: 'wide', brows: 'worried', mouth: 'o' } } });
      if (c.t >= 1.3) s.mum.hide();
      sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot'] }); loot(s, c, {});
    } },
  // 17 ─ past the roofs, past the clock, nothing under her but the square
  { id: 'past', line: 'L17', clock: '12:02', pad: [0.1, 0.35], cutAt: [1.5, 2.42], wide: true,
    shots: [{ pos: [5.4, 7.7, -2.0], look: [0.6, 8.1, -6.0], fov: 44 }, { pos: [0.5, 10.0, -2.3], look: [0.25, 10.05, -8.5], fov: 15, dolly: [0, 0, 0] }, { pos: [0.5, 15.3, -8.3], look: [0.1, 0, -9.9], fov: 58 }],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.4 }, { at: 1.5, name: 'tick', gain: 0.7 }, { at: 1.9, name: 'tick', gain: 0.7 }, { at: 2.42, name: 'sting', gain: 0.55 }, { at: 2.5, name: 'rumble', gain: 0.4 }],
    act(s, c) {
      const t = c.t;
      if (t < 1.5) poppyAir(s, c, [0.6, 7.6 + 0.7 * t, -5.9 - 0.3 * t], { yaw: 50, roll: 20 + 30 * t, fear: 0.8 });
      else if (t < 2.42) poppyAir(s, c, [-0.25 + 0.55 * (t - 1.5), 9.9 + 0.3 * (t - 1.5), -8.5], { yaw: 0, roll: -40 + 60 * (t - 1.5), fear: 1 });
      else poppyAir(s, c, [0.15, 12.2 + 0.2 * (t - 2.42), -9.3], { yaw: 0, pitch: -84, fear: 1, rope: false, pose: { armL: [130, 30, 0], armR: [130, 30, 0] } });
      family(s, c, { poppy: false, max: { up: 40, ex: { eyes: 'shock', brows: 'worried', mouth: 'o' } }, mum: { up: 40 }, gran: { up: 40 } }); square(s, c, 1, { up: 30 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot'] }); loot(s, c, {});
    } },
  // 18 ─ 12:03: two minutes until she falls
  { id: 'timer', line: 'L18', clock: '12:03', pad: [0.1, 0.35], cutAt: ['w:two-0.08'], wide: true,
    shots: [TOWER, { pos: [1.3, 13.3, -5.6], look: [-0.26, 11.45, -15.5], fov: 40 }],
    sfx: [{ at: 0.05, name: 'tick', gain: 0.9 }, { at: 0.1, name: 'ding', gain: 0.6 }, { at: 'w:two', name: 'tick', gain: 0.6 }, { at: 'w:minutes', name: 'tick', gain: 0.6 }, { at: 'w:until', name: 'tick', gain: 0.6 }, { at: 'w:falls', name: 'tick', gain: 0.6 }, { at: 'w:falls+0.3', name: 'tick', gain: 0.6 }],
    act(s, c) {
      poppyAir(s, c, [S0[0], 12.6 + 0.1 * c.u, S0[2] + 0.6 * (1 - c.u)], { yaw: 0, roll: 30 * sin(c.T * 0.5), fear: 1 });
      family(s, c, { poppy: false, max: { up: 40, ex: { eyes: 'shock', brows: 'worried', mouth: 'o' } }, mum: { up: 40 }, gran: { up: 40 } }); square(s, c, 1, { up: 30 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot'] }); loot(s, c, {});
    } },
  // 19 ─ the whole town just held on tighter
  { id: 'town', line: 'L19', pad: [0.1, 0.3], cutAt: ['w:held-0.1'],
    shots: [{ pos: [2.6, 2.2, -5.2], look: [0.2, 1.6, -8.3], fov: 52 }, { pos: [-0.5, 3.6, -2.5], look: [0, 1.5, -5.4], fov: 52 }],
    sfx: [{ at: 'w:held', name: 'creak', gain: 0.6 }, { at: 'w:tighter', name: 'creak', gain: 0.7 }, { at: 'w:tighter+0.2', name: 'squeak', gain: 0.4 }],
    act(s, c) {
      const k = smooth(seg(c.t, c.w('just'), c.w('tighter') + 0.2)), ex = { eyes: 'wide', brows: 'worried', mouth: 'teeth' };
      square(s, c, 1, { up: 34, tight: k, ex });
      family(s, c, { poppy: false, max: { up: 40, ex: { eyes: 'wide', brows: 'worried', mouth: 'flat' } }, mum: { up: 38, tight: k, ex }, gran: { up: 38, tight: k, ex } }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot'] }); loot(s, c, {});
    } },
  // 20 ─ so Max did the one thing he had never done: he let go
  { id: 'letgo', line: 'L20', music: 'hero', pad: [0.1, 0.85], cutAt: [1.9, 3.32, 4.02], wide: true,
    shots: [{ pos: [-0.8, 2.45, -4.0], look: [-0.2, 2.4, -5.6], fov: 36 }, { pos: [-0.7, 2.55, -4.2], look: [-0.2, 2.55, -5.6], fov: 34 }, { pos: [-0.75, 2.4, -5.05], look: [-0.02, 2.27, -5.38], fov: 32 }, { pos: [3.6, 4.5, -3.0], look: [0.2, 5.5, -6.5], fov: 56 }],
    sfx: [{ at: 0.3, name: 'tick', gain: 0.5 }, { at: 1.0, name: 'tick', gain: 0.5 }, { at: 1.7, name: 'tick', gain: 0.5 }, { at: 2.4, name: 'tick', gain: 0.5 }, { at: 'w:let', name: 'creak', gain: 0.5 }, { at: 'w:go', name: 'pop', gain: 0.8 }, { at: 'w:go+0.42', name: 'boing', gain: 0.7 }, { at: 'w:go+0.45', name: 'whoosh', gain: 0.9 }],
    act(s, c) {
      const t = c.t, tl = c.w('let') + 0.1, tk = W(c, 'w:go+0.42'), open = smooth(seg(t, tl, tl + 0.25)), u = t - tk;
      if (u < 0) {
        const ch = maxOn(s, c, 1, { up: t < 1.9 ? 36 : 20 * (1 - open), ex: t < 1.9 ? { eyes: 'wide', brows: 'worried', mouth: 'flat' } : t < 2.9 ? { eyes: 'closed', brows: 'worried', mouth: 'flat' } : { eyes: 'open', brows: 'angry', mouth: 'flat' } });
        ch.pose({ armL: [80 - 20 * open, -26 + 70 * open, 0], armR: [80 - 20 * open, -26 + 70 * open, 0], legL: 58 + 30 * sat((t - tl - 0.3) * 4), legR: 58 + 30 * sat((t - tl - 0.3) * 4) });
      } else {
        const k = 1 - Math.exp(-u * 1.1), P = [-0.1 + 0.4 * k, 2.25 + 12 * k, -5.6 - 4.6 * k];
        fl(s, 'kid', P, 180, 55, 0).pose({ armL: [168, 10, 0], armR: [168, 10, 0], legL: 8, legR: -8, head: [40, 0, 0] }).expr({ eyes: 'open', brows: 'angry', mouth: 'teeth' });
      }
      family(s, c, { poppy: false, max: false, mum: { up: 40, ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, free: u > 0 ? [0, 165, 0] : undefined }, gran: { up: 40, ex: { eyes: 'wide', brows: 'raised', mouth: 'o' } } });
      if (t < 4.02) s.mum.hide();
      poppyAir(s, c, S0, { fear: 1 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot'] }); loot(s, c, {});
    } },
  // 21 ─ he caught her.  But you can't swim in air.  They were stuck.
  { id: 'caught', line: 'L21', pad: [0.1, 0.45], cutAt: ['w:but-0.12', 'w:they-0.1'], wide: true,
    shots: [{ pos: [2.7, 12.5, -7.1], look: [0.2, 12.7, -9.9], fov: 44 }, { pos: [2.5, 13.0, -9.6], look: [0.2, 12.75, -10.0], fov: 44 }, { pos: [7.5, 2.2, 2.5], look: [0.6, 10.2, -11], fov: 52 }],
    sfx: [{ at: 0.02, name: 'whoosh', gain: 0.7 }, { at: 'w:her', name: 'thud', gain: 0.5 }, { at: 'w:her+0.05', name: 'ding', gain: 0.6 }, { at: 'w:swim', name: 'squeak', gain: 0.4 }, { at: 'w:in', name: 'squeak', gain: 0.4 }, { at: 'w:air', name: 'squeak', gain: 0.4 }, { at: 'w:stuck', name: 'wah', gain: 0.6 }],
    act(s, c) {
      const t = c.t, tc = c.w('her'), sw = t > c.w('but') - 0.12 && t < c.w('they') - 0.1;
      if (t < tc) {
        const k = easeOut(seg(t, 0, tc)); poppyAir(s, c, S0, { fear: 1, yaw: 30, pose: { armL: [100, 20, 0], armR: [100, 20, 0] } });
        fl(s, 'kid', mix3([0.9, 10.2, -6.4], [S0[0] - 0.2, S0[1] - 0.1, S0[2] + 0.35], k), 190, 60 * (1 - k), 0).pose({ armL: [165 - 80 * k, 10, 0], armR: [165 - 80 * k, 10, 0], head: [36 * (1 - k), 0, 0] }).expr({ eyes: 'open', brows: 'angry', mouth: 'teeth' });
      } else pair(s, c, S0, 40 + (sw ? 50 : 0) + 60 * Math.exp(-(t - tc) * 2), { swim: sw ? 1 : 0, ex: t < tc + 0.9 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'wide', brows: 'worried', mouth: 'teeth' }, exG: t < tc + 0.9 ? { eyes: 'happy', mouth: 'grin' } : { eyes: 'wide', brows: 'worried', mouth: 'o' } });
      family(s, c, { poppy: false, max: false, mum: { up: 40 }, gran: { up: 40 } }); square(s, c, 1, { up: 30 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot'] }); loot(s, c, {});
    } },
  // 22 ─ 12:04.  Then a pigeon feather floated by.
  { id: 'feather', line: 'L22', clock: '12:04', pad: [0.1, 0.35], cutAt: ['w:then-0.25', 'w:feather-0.15'], wide: true,
    shots: [{ pos: [1.4, 13.2, -8.0], look: [0.2, 13.08, -10.0], fov: 40 }, { pos: [2.0, 13.5, -8.1], look: [0.1, 13.1, -10.0], fov: 50 }, { pos: [1.0, 13.25, -8.3], look: [0.2, 13.15, -9.95], fov: 38 }],
    sfx: [{ at: 0.05, name: 'tick', gain: 0.9 }, { at: 0.1, name: 'ding', gain: 0.6 }, { at: 0.7, name: 'tick', gain: 0.5 }, { at: 'w:then-0.2', name: 'whoosh', gain: 0.4 }, { at: 'w:pigeon', name: 'squeak', gain: 0.35 }, { at: 'w:feather', name: 'shimmer', gain: 0.45 }],
    act(s, c) {
      const t = c.t, tp = c.w('then') - 0.25, u = (t - tp) / 1.3;
      pair(s, c, S0, 28, { ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: t > c.w('feather') - 0.15 ? [0.5, 0.2] : [0, 0] }, exG: { eyes: 'wide', brows: 'worried', mouth: 'o', look: t > c.w('feather') - 0.15 ? [0.3, 0.2] : [0, 0] } });
      if (u > 0 && u < 1.2) { const r = life.pigeon(s.lib, c.T, { at: [S0[0] - 2.6 + 4.6 * u, S0[1] + 0.75 + 0.2 * sin(u * 6), S0[2] + 0.5], heading: 90, fly: 0.17 }); r.visible = true; r.scale.setScalar(1.5); }
      const fu = Math.max(0, t - c.w('feather') + 0.5); show(s.lib.Feather, [S0[0] + 0.55 - 0.16 * fu + 0.06 * sin(c.T * 2), S0[1] + 0.5 - 0.17 * fu + 0.03 * sin(c.T * 3.1), S0[2] + 0.55], [0.5 * sin(c.T * 1.7), 0.4, 0.3 * sin(c.T * 1.2)], t > c.w('then') ? 1.1 : 0.001);
      square(s, c, 1, { up: 30 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot'] }); loot(s, c, {});
    } },
  // 23 ─ and Max remembered the one thing you never do
  { id: 'idea', line: 'L23', pad: [0.1, 0.3], cutAt: ['w:the-0.05', 'w:you-0.08'], wide: true,
    shots: [{ pos: [0.85, 13.25, -8.5], look: [0.02, 13.18, -9.92], fov: 32 }, { pos: [1.2, 1.5, -5.2], look: [8, 5.6, -6.7], fov: 56, shake: 0.6 }, { pos: [0.5, 12.95, -8.1], look: [0.2, 12.8, -10.0], fov: 44 }],
    sfx: [{ at: 'w:remembered', name: 'plink', note: 3, gain: 0.5 }, { at: 'w:the-0.05', name: 'pop', gain: 0.8 }, { at: 'w:the-0.04', name: 'whoosh', gain: 0.9 }, { at: 'w:you-0.08', name: 'ding', gain: 0.6 }, { at: 'w:never', name: 'slide', gain: 0.4 }],
    act(s, c) {
      const t = c.t, f0 = c.w('the') - 0.05, f1 = c.w('you') - 0.08;
      if (t >= f0 && t < f1) {            // what he remembers: the postie
        sneeze(s, c, t - f0 + 0.02, [0, 0]); const f = SQ.florist; hold(s, c, 'florist', f.P, { ...f, ex: { eyes: 'shock', mouth: 'o' }, up: 30 });
        square(s, c, 1, { skip: ['postie', 'florist'] }); sky(s, c, 1); loot(s, c, {}); return;
      }
      const turn = smooth(seg(t, f1 + 0.1, f1 + 0.6)), idea = t > c.w('remembered');
      if (t < f1) { pair(s, c, S0, 28, { ex: idea ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0.6, 0.1] } : { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [0.6, 0.1] }, exG: { eyes: 'wide', brows: 'worried', mouth: 'o' } });
        show(s.lib.Feather, [S0[0] + 0.3 + 0.04 * sin(c.T * 2), S0[1] + 0.22 + 0.03 * sin(c.T * 3.1), S0[2] + 0.5], [0.5 * sin(c.T * 1.7), 0.4, 0.3 * sin(c.T * 1.2)], 1.1); }
      else { const [m, p] = pair(s, c, S0, lerp(28, 0, turn), { tuck: turn > 0.5, ex: { eyes: 'happy', brows: 'raised', mouth: 'grin' }, exG: { eyes: 'wide', brows: 'raised', mouth: 'flat', look: [-0.5, 0] } });
        m.pose({ armR: [lerp(34, 100, turn), lerp(16, -24, turn), 0] }); const h = p.headPos().toArray(); show(s.lib.Feather, mix3([S0[0] + 0.3, S0[1] + 0.22, S0[2] + 0.5], [h[0] + 0.13, h[1] - 0.05, h[2] + 0.2], turn), [0.15, 0.2, 0.15], 1.0); }
      square(s, c, 1, { up: 30 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot'] }); loot(s, c, {});
    } },
  // 24 ─ "Ah... ah... ACHOO!"
  { id: 'achoo', line: 'L24', music: 'stop', pad: [0.15, 0.7], cutAt: [1.0, 2.86], wide: true,
    shots: [{ pos: [0.6, 13.2, -8.3], look: [0.2, 13.1, -9.9], fov: 34 }, { pos: [0.38, 13.16, -8.6], look: [0.2, 13.12, -9.9], fov: 32 }, { pos: [0.7, 13.5, -7.2], look: [0.1, 11.5, -16.2], fov: 50, shake: 0.7 }],
    sfx: [{ at: 0.2, name: 'squeak', gain: 0.3 }, { at: 1.1, name: 'squeak', gain: 0.35 }, { at: 2.88, name: 'pop', gain: 1 }, { at: 2.89, name: 'boom', gain: 0.7 }, { at: 2.9, name: 'whoosh', gain: 1 }, { at: 3.1, name: 'slide', gain: 0.6 }],
    act(s, c) {
      const t = c.t, go = 2.88, u = t - go, back = Math.max(life.pulse(t - 0.25, 0.3, 0.3, 0.2), life.pulse(t - 1.1, 0.3, 0.45, 0.2), 1.3 * life.pulse(t - 2.08, 0.5, 0.25, 0.05));
      const k = u > 0 ? 1 - Math.exp(-u * 4.2) : 0, P = mix3(S0, S1, k), [m, p] = pair(s, c, P, 0, { tuck: true, roll: u > 0 ? 14 * sin(u * 9) * Math.exp(-u * 2) : 0, ex: u > 0 ? { eyes: 'shock', brows: 'raised', mouth: 'scream' } : { eyes: 'happy', brows: 'raised', mouth: 'grin' },
        exG: u > 0 ? { eyes: 'closed', brows: 'worried', mouth: 'scream' } : back > 0.4 ? { eyes: 'closed', brows: 'worried', mouth: 'o' } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0, -0.7] } });
      p.pose({ head: [u > 0 ? -30 * Math.exp(-u * 5) : 24 * back, 0, 0], armL: [60 + 30 * back, 30, 0], armR: [60 + 30 * back, 30, 0] }); m.pose({ armR: [100, -26, 0] });
      const h = p.headPos().toArray(); if (u < 0) show(s.lib.Feather, [h[0] + 0.13 + 0.02 * sin(c.T * 17), h[1] - 0.05 + 0.012 * sin(c.T * 23), h[2] + 0.2], [0.15, 0.2, 0.15 + 0.25 * sin(c.T * 17)], 1.0);
      else { show(s.lib.Feather, [S0[0] + 0.1 + u * 0.3, S0[1] - 0.05 + 0.4 * u, S0[2] + 0.3 + 1.5 * u], [u * 9, u * 5, u * 7], 1.1);
        s.puff.forEach((o, i) => show(o, [S0[0] + 0.25 * cos(i * 1.1) * (0.4 + u), S0[1] - 0.1 + 0.25 * sin(i * 1.7) * (0.4 + u), S0[2] + 0.35 + u * (0.8 + 0.25 * i)], [0, 0, 0], sat(1 - u * 1.3) * (1 + 0.5 * i) + 0.001)); }
      square(s, c, 1, { up: 30 }); sky(s, c, 1, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot'] }); loot(s, c, {});
    } },
  // 25 ─ at 12:05 they dropped, right into the mayor's net, with everything else
  { id: 'fall', line: 'L25', clock: [['w:twelve', '12:05']], music: 'hero', pad: [0.3, 0.6], cutAt: ['w:right-0.22', 'w:with-0.2'], wide: true, fountain: 1,
    shots: [{ pos: [2.5, 11.6, -13.3], look: [0.1, 11.1, -16.0], fov: 46 }, { pos: [3.5, 9.0, -12.1], look: [0.2, 6.5, -16.1], fov: 50, shake: 0.4 }, { pos: [-3.2, 9.9, -11.7], look: [0.1, 6.4, -16.0], fov: 56, shake: 0.4 }],
    sfx: [{ at: 'w:twelve', name: 'tick', gain: 0.9 }, { at: 'w:twelve+0.05', name: 'ding', gain: 0.7 }, { at: 'w:five', name: 'powerdown', gain: 0.7 }, { at: 'w:they', name: 'slide', gain: 0.6 }, { at: 'w:they+0.86', name: 'boing', gain: 0.9 }, { at: 'w:they+0.88', name: 'thud', gain: 0.8 }, { at: 'w:they+1.3', name: 'boing', gain: 0.5 },
      ...[0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.96, 1.12].map((d, i) => ({ at: `w:with+${(0.35 + d).toFixed(2)}`, name: i % 3 === 2 ? 'boing' : 'thud', gain: 0.75 }))],
    act(s, c) {
      const t = c.t, td = c.w('they'), u = t - td, land = 0.86, rain = t - c.w('with') + 0.2;
      if (u < land) { const y = u < 0 ? S1[1] : lerp(S1[1], RIM + sag(0, 0.5) + 0.4, (u / land) ** 2); pair(s, c, [S1[0], y, S1[2] + 0.1], 20, { ex: u < 0 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [0, -0.8] } : { eyes: 'shock', brows: 'worried', mouth: 'scream' }, exG: u < 0 ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.8] } : { eyes: 'shock', mouth: 'scream' } }); }
      else { const b = u - land, hop = 0.5 * Math.exp(-b * 2.6) * Math.abs(sin(b * 6.5)); const [m, p] = kidsInNet(s, c, { ex: rain > 0.4 ? { eyes: 'closed', brows: 'worried', mouth: 'teeth' } : { eyes: 'wide', brows: 'raised', mouth: 'o' }, exG: rain > 0.4 ? { eyes: 'happy', brows: 'raised', mouth: 'open' } : { eyes: 'happy', mouth: 'grin' } }); m.group.position.y += hop; p.group.position.y += hop * 1.2; }
      const g = 1 - easeIn(seg(t, td - 0.05, td + 0.25)); square(s, c, g, { up: 30 * g }); sky(s, c, g, { skip: ['Ball', 'BalloonsRoot', 'KiteRoot', 'hat1', 'hat2', 'bike1', 'TrafficCone', 'ShoppingBag', 'Skateboard'] });
      loot(s, c, { day: rain > 0 ? 1 : 0, rain: rain > 0 ? rain : null, bounce: u - land });
    } },
  // 26 ─ "Ha!  Whatever lands in my net is mine!"
  { id: 'mine', line: 'L26', pad: [0.1, 0.3], cutAt: ['w:whatever-0.2', 'w:is-0.12'], wide: true, fountain: 1,
    shots: [{ pos: [-4.2, 1.2, -10.6], look: [-0.6, 3.8, -14.6], fov: 58 }, { pos: [-0.9, 0.75, -14.7], look: [MG[0], 1.25, MG[1]], fov: 46 }, { pos: [-1.7, 1.6, -12.0], look: [-0.1, 7.45, -13.72], fov: 30 }],
    sfx: [{ at: 'w:ha', name: 'thud', gain: 0.6 }, { at: 'w:ha+0.02', name: 'click', gain: 0.6 }, { at: 'w:mine', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const t = c.t, pt = smooth(seg(t, c.w('whatever') - 0.1, c.w('whatever') + 0.2));
      const ch = mayorStand(s, c, MG, { f: 168, up: 40, pose: { armR: [lerp(-14, 150, pt), 16, 0], torso: [-12, 0, 0] }, ex: { eyes: 'happy', brows: 'angry', mouth: 'grin' } }); life.react(ch, t, c.w('ha') - 0.05, 'laugh', { hold: 0.6 });
      kidsInNet(s, c, { peek: smooth(seg(t, 0.4, 1.4)), ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth' }, exG: t > c.w('is') ? { eyes: 'open', brows: 'raised', mouth: 'flat', look: [-0.9, 0] } : { eyes: 'wide', brows: 'raised', mouth: 'o' } });
      ground(s, c, { ex: { eyes: 'open', brows: 'worried', mouth: 'flat' } }); loot(s, c, { day: 1 });
    } },
  // 27 ─ but Poppy lets go of everything.  Even knots.
  { id: 'knots', line: 'L27', pad: [0.1, 0.55], cutAt: ['w:lets-0.05', 'w:even-0.2'], wide: true, fountain: 1,
    shots: [{ pos: [0.6, 8.0, -11.6], look: [0, 7.8, -13.6], fov: 36 }, { pos: [2.2, 8.2, -11.0], look: [2.2, 7.65, -13.6], fov: 50 }, { pos: [5.0, 8.0, -12.2], look: [3.6, 7.6, -13.5], fov: 44 }],
    sfx: [{ at: 'w:lets', name: 'plink', note: 2, gain: 0.5 }, { at: 'w:of', name: 'creak', gain: 0.4 }, { at: 'w:even', name: 'creak', gain: 0.6 }, { at: 'w:knots', name: 'pop', gain: 1 }, { at: 'w:knots+0.05', name: 'slide', gain: 0.6 }, { at: 'w:knots+0.3', name: 'creak', gain: 0.8 }],
    act(s, c) {
      const t = c.t, crawl = smooth(seg(t, c.w('lets'), c.w('even') - 0.2)), pop = t > c.w('knots');
      const gp = mix3([0.35, RIM - 0.12, NC[1] + 2.74], [3.45, RIM - 0.1, NC[1] + 2.78], crawl);
      const [m, p] = kidsInNet(s, c, { peek: 1, prop: seg(t, 0, 0.5), gp, gyaw: 60 * crawl, ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [0.8 * crawl, 0] }, exG: pop ? { eyes: 'happy', brows: 'raised', mouth: 'open' } : { eyes: 'open', brows: 'angry', mouth: 'grin' } });
      if (crawl > 0.9) p.pose({ armL: [150, -10 + 8 * sin(c.T * 14), 0], armR: [150, 20 - 8 * sin(c.T * 14), 0], head: [30, 0, 0] });
      mayorStand(s, c, MG, { f: 168, up: 40, pose: { armR: [150, 16, 0] }, ex: pop ? { eyes: 'shock', brows: 'worried', mouth: 'o' } : { eyes: 'happy', brows: 'angry', mouth: 'grin' } });
      ground(s, c, {}); loot(s, c, { day: 1, knot: !pop }); if (!pop) s.lib.NetKnotFR.rotation.z = 0.25 * sin(c.T * 14) * sat(crawl * 3 - 2);
    } },
  // 28 ─ and the whole town got its stuff back
  { id: 'back', line: 'L28', music: 'tag', pad: [0.15, 1.2], cutAt: ['w:got-0.1', 2.75], wide: true, fountain: 1,
    shots: [{ pos: [-3.7, 1.6, -9.8], look: [-0.4, 3.2, -14.8], fov: 62, shake: 0.6 }, { pos: [2.7, 1.6, -11.0], look: [0.3, 1.3, -14.1], fov: 58, shake: 0.3 }, { pos: [-2.6, 0.6, -11.9], look: [-0.6, 0.4, -12.9], fov: 44 }],
    sfx: [{ at: 0.05, name: 'creak', gain: 0.9 }, { at: 0.12, name: 'pop', gain: 0.8 }, { at: 0.2, name: 'rumble', gain: 0.8 }, ...[0.75, 0.9, 1.0, 1.12, 1.25, 1.4, 1.55, 1.7].map((at, i) => ({ at, name: i % 3 === 1 ? 'crash' : 'thud', gain: i % 3 === 1 ? 0.5 : 0.85 })), { at: 1.8, name: 'boing', gain: 0.6 }, { at: 2.0, name: 'kaching', gain: 0.5 }, { at: 2.8, name: 'wah', gain: 0.6 }],
    act(s, c) {
      const t = c.t, tip = t - 0.1, hit = 0.95;
      loot(s, c, { day: 1, tip });
      // the two slide out on top of everything
      for (const [n, x, i, top] of [['kid', -0.45, 2, [-0.75, 1.0, -13.6]], ['girl', 0.5, 4, [0.05, 1.25, -13.75]]]) { const [P, p] = spill([x, RIM - 0.1, NC[1] + 2.7], x, tip - 0.25, i), Q = p >= 1 ? top : p > 0.55 ? mix3(P, top, (p - 0.55) / 0.45) : P;
        fl(s, n, [Q[0], Q[1] + 0.3, Q[2]], 0, lerp(82, -18, sat(p * 1.6)), 0).pose({ armL: [p < 1 ? 150 : 0, p < 1 ? 20 : 150, 0], armR: [p < 1 ? 150 : 0, p < 1 ? 20 : 150, 0], legL: 70 * sat(p * 2), legR: 60 * sat(p * 2) }).expr(n === 'girl' ? { eyes: 'happy', brows: 'raised', mouth: 'open' } : p < 1 ? { eyes: 'shock', mouth: 'scream' } : { eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
      // the mayor sees it coming
      if (t < hit) mayorStand(s, c, MG, { f: 168, up: 40, pose: { armL: [140, 30, 0], armR: [140, 30, 0], torso: [-16, 0, 0] }, ex: { eyes: 'shock', brows: 'worried', mouth: 'scream' } });
      else { const ch = fl(s, 'mayor', [-0.55, 0.3, -12.85], 0, 86, 0); ch.pose({ armL: [150, 40, 0], armR: [150, 40, 0], head: [40, 0, 0] }).expr({ eyes: 'closed', brows: 'worried', mouth: 'flat' }); }
      ground(s, c, { look: [0, 1.5, -14], ex: { eyes: 'happy', brows: 'raised', mouth: 'open' }, re: [1.5, 'cheer', { hold: 9 }] });
    } },
  // 29 ─ the next day at noon, somebody unbuckled the mayor's boots
  { id: 'nextday', line: 'L29', clock: '12:00', pad: [0.15, 0.8], cutAt: ['w:somebody-0.1', 2.4], wide: true, bootsOff: true,
    shots: [{ pos: [-1.5, 1.3, -2.9], look: [-2.2, 1.5, -6.6], fov: 56 }, { pos: [-1.3, 0.45, -4.8], look: [-2.2, 0.28, -6.25], fov: 38 }, { pos: [-0.9, 1.0, -3.6], look: [-2.2, 1.4, -6.3], fov: 62 }],
    sfx: [{ at: 0.05, name: 'ding', gain: 0.6 }, { at: 'w:unbuckled', name: 'click', gain: 1 }, { at: 'w:unbuckled+0.42', name: 'click', gain: 1 }, { at: 'w:mayors+0.15', name: 'pop', gain: 0.7 }, { at: 'w:mayors+0.2', name: 'boing', gain: 0.6 }, { at: 'w:boots+0.3', name: 'slide', gain: 0.5 }],
    act(s, c) {
      const t = c.t, b1 = c.w('unbuckled'), b2 = b1 + 0.42, up = Math.max(0, t - c.w('mayors') - 0.15), y = 0.5 * up + 0.55 * up * up, sc = characters.mayor.scale;
      const ch = put(s, 'mayor', MB[0], MB[1], 0, y); life.idle(ch, c.T, { mood: 'happy' });
      if (up > 0) ch.pose({ armL: [20 * sin(c.T * 14), 100, 0], armR: [-20 * sin(c.T * 14), 100, 0], legL: 24 * sin(c.T * 11), legR: -24 * sin(c.T * 11), head: [-20, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' });
      else ch.pose({ armL: [0, 38, 50], armR: [0, 38, 50], torso: [-8, 0, 0], head: [8, 0, 0], legL: 0, legR: 0 }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.bootsG.forEach((o, i) => { show(o, [MB[0] + (i ? -1 : 1) * 0.115 * sc, 0, MB[1]], [0, 0, 0], sc); o.buckle.rotation.x = -1.9 * easeOut(seg(t, i ? b2 : b1, (i ? b2 : b1) + 0.14)); });
      // Poppy behind his legs, on her rope
      const peek = smooth(seg(t, b1 - 0.5, b1 - 0.1)), p = fl(s, 'girl', [MB[0] - 0.55 + 0.1 * peek, 0.42, MB[1] - 0.45 + 0.42 * peek], 30, 40, 0); rope(s, [-3.6, 0.55, -7.0], mid(s, p));
      p.pose({ armL: [95, -10, 0], armR: [95 + 12 * sin(c.T * 16) * (t > b1 - 0.2 && t < b2 + 0.2 ? 1 : 0), 14, 0], legL: 14 * sin(c.T * 2), legR: -14 * sin(c.T * 2), head: [26, 0, 0] }).expr(up > 0 ? { eyes: 'happy', brows: 'raised', mouth: 'open' } : { eyes: 'open', brows: 'angry', mouth: 'grin' });
      world(s, c, 1, { fam: { poppy: false }, sq: { each: (q) => { if (up > 0.2) q.expr({ eyes: 'wide', brows: 'raised', mouth: 'o' }); } }, sk: { skip: ['Ball'] } });
    } },
  // 30 ─ Grandma: "Whatever lands in the net is ours now.  That's the rule."
  { id: 'ours', line: 'L30', clock: [[0.3, '12:05']], pad: [1.0, 0.35], cutAt: [0.98, 'w:thats-0.25'], wide: true, fountain: 1, ours: true,
    shots: [{ pos: [3.4, 8.7, -10.6], look: [0.3, 8.2, -16.1], fov: 50, shake: 0.3 }, { on: 'grandma', dist: 1.55, yaw: 6, pitch: 0, fov: 44 }, SIGNCU],
    sfx: [{ at: 0.3, name: 'tick', gain: 0.8 }, { at: 0.34, name: 'powerdown', gain: 0.6 }, { at: 0.42, name: 'slide', gain: 0.6 }, { at: 0.84, name: 'boing', gain: 1 }, { at: 0.86, name: 'thud', gain: 0.9 }, { at: 'w:ours', name: 'kaching', gain: 0.5 }, { at: 'w:rule', name: 'knock', gain: 0.7 }, { at: 'w:rule+0.2', name: 'knock', gain: 0.6 }],
    act(s, c) {
      const t = c.t, u = t - 0.42, land = 0.42;
      const y = u < 0 ? 11 : u < land ? lerp(11, RIM + sag(0.3, 0.3) + 0.35, (u / land) ** 2) : RIM + sag(0.3, 0.3) + 0.35 + 0.5 * Math.exp(-(u - land) * 2.6) * Math.abs(sin((u - land) * 6.5));
      fl(s, 'mayor', [0.3, y, NC[1] + 0.3], 20, u < land ? 20 * sin(c.T * 9) : 78, u < land ? 20 * cos(c.T * 7) : 0).pose({ armL: [150, 40, 0], armR: [150, 40, 0], legL: 20 * sin(c.T * 12), legR: -20 * sin(c.T * 12) }).expr(u < land ? { eyes: 'shock', mouth: 'scream' } : { eyes: 'closed', brows: 'angry', mouth: 'flat' });
      loot(s, c, { skip: ['Car', 'bike0', 'hat0', 'Suitcase', 'Crate'], bounce: u - land });
      const g = put(s, 'grandma', -3.4, -12.55, 12); life.idle(g, c.T, {}); const pt = smooth(seg(t, c.w('thats'), c.w('thats') + 0.25));
      g.pose({ armL: [38, -30, 0], armR: [lerp(38, 20, pt), lerp(-30, 70, pt), 0], head: [lerp(14, 0, smooth(seg(t, 1.0, 1.5))), -20 * pt, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const k = put(s, 'kid', -4.25, -12.25, 30); life.idle(k, c.T, { mood: 'happy' }); k.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const p = put(s, 'girl', -2.55, -12.95, -24); life.idle(p, c.T, { mood: 'happy' }); p.pose({ armR: [0, 150 * pt, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' });
      ground(s, c, { skip: ['mum', 'kid_afro', 'dad'], ex: { eyes: 'happy', brows: 'raised', mouth: 'smile' }, re: [c.w('ours') + 0.1, 'cheer', { hold: 1.2 }] });
    } },
  // 31 ─ he can float out tomorrow.  Because (and round it goes)
  { id: 'loop', line: 'L31', clock: [['w:because-0.03', '12:00']], pad: [0.12, 0], cutAt: ['w:because-0.03'], wide: true, ours: true,
    shots: [{ pos: [2.0, 1.5, -12.3], look: [0.3, 6.5, -15.9], fov: 28 }, FAM],
    sfx: [{ at: 0.1, name: 'creak', gain: 0.5 }, { at: 'w:tomorrow', name: 'wah', gain: 0.45 }],
    act(s, c) {
      const t = c.t, tb = c.w('because') - 0.03;
      if (t < tb) {
        fl(s, 'mayor', [0.3, RIM + sag(0.3, 0.3) + 0.32, NC[1] + 0.3], 20, 80, 0).pose({ armL: [150, 50, 0], armR: [150, 50, 0], head: [34, 0, 0], legL: 10 * sin(c.T * 3), legR: -10 * sin(c.T * 3) }).expr({ eyes: 'open', brows: 'angry', mouth: 'flat' });
        loot(s, c, { skip: ['Car', 'bike0', 'hat0', 'Suitcase', 'Crate'] }); ground(s, c, { ex: { eyes: 'happy', mouth: 'smile' } });
      } else world(s, c, lerp(0.1, 0.42, sat((t - tb) / (c.dur - tb))), { fam: { friend: true }, sq: { skip: ['kid_backpack'] } });
    } },
];
const BEAT = Object.fromEntries(beats.map(b => [b.id, b]));
{ let last = '12:00'; for (const b of beats) { b._clock0 = last; if (b.clock !== undefined) last = Array.isArray(b.clock) ? b.clock.at(-1)[1] : b.clock; } }
