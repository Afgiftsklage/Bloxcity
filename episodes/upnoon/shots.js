// UPNOON: "Upside-Down Noon"  (narrated-run test 1 of 3, Mads 12 Dec 2026: fast kid narrator ~4 words/s, ~120 s, a new place every few lines)
// Pure data + pose functions so the same file drives the renderer and tools/retime.mjs.  Built on dec05b (gravity at noon): same town, the gravity prop pack, the on-screen clock.
// Each beat: { id, line, clock ('hh:mm' | [[at, 'hh:mm'], ...] | '' hides it), shots, cutAt, wide, act(stage, ctx), sfx, music }
// Two places: THE TOWN (blender/library/town.py: x right, y up, z toward the viewer; Main Street along x at z = 0, the square x -7..7 z -19.5..-4.7,
// fountain (0, -10), town hall + clock tower behind it) and THE FAMILY HOUSE (lib/set_frontyard.glb moved to x + 400: house front wall at z = 0 facing +z,
// door at x 0, upper windows at x -2.2 / 0 / +2.2 (sill y 3.45), picket fence at z 8.36).
// The rule: at 12:00 gravity flips for one minute; everything that is not tied down falls UP and never comes back.  g = 1 means upside-down, 0 means normal.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { seg, smooth, easeOut, easeIn, lerp, sat, rad } from '../../web/src/engine/util.js';
import { TOWN_SET, townDay } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 445], y: [0.05, 80], z: [-40, 40] } };
const CROWD = ['pickle', 'baker', 'postie', 'officer', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'dad', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro'];
const resize = (d, k) => ({ ...d, scale: +(d.scale * k).toFixed(3), height: +(d.height * k).toFixed(3), leg: +(d.leg * k).toFixed(3) });
// Max (kid, the narrator) is the big brother, Poppy (girl) the little sister: the same rigs as in the other town episodes
export const characters = { kid: resize(TOWN_CAST.kid_cap, 1.1), girl: resize(TOWN_CAST.kid_pigtails, 0.88), grandma: TOWN_CAST.grandma, mum: TOWN_CAST.mum, ...Object.fromEntries(CROWD.map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const hash = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const W = (c, a) => { if (typeof a !== 'string') return a < 0 ? c.dur + a : a; const m = a.match(/^w:([a-z0-9]+)([+-][\d.]+)?$/); return c.w(m[1]) + (m[2] ? +m[2] : 0); };
const NP = [0.02, 0.05];                                         // narrator beats: no gaps (the study's pace rule)

// ---- marks
const FX = 400, FY = 0.012, H = (x, y, z) => [FX + x, y, z];      // the family house (frontyard set), lifted a hair over the town's ground
const WIN = H(-2.2, 3.45, 0.02);                                    // Max's window (upper left), sill height
const PORCH = H(0.6, 0, 0.75), POST = H(1.35, 0, 0.45), KID = [1.4, 2.6];  // POST = a short wooden mooring post by the step (the porch's own posts are hidden: they blocked every close-up)           // where Mum / Grandma stand on the step, the porch post the rope is tied to
const FENCE = H(3.2, 0.66, 8.36);                                   // where the kite is tied to the fence
const BAK = [11.5, -5.2];                                           // bakery front
const PIK = [-11.5, -5.2];                                          // Mr Pickle's shop front
const MID = [0.2, -5.6];                                              // the middle of the square, where Poppy waits
const SIGN = [3.6, -17.6];                                          // the town's sign by the town hall steps
const CLOUD = [0.4, 20.4, -7.4];                                      // the low cloud over the square that Poppy touches

// ---- cameras used more than once
const SQW = { pos: [1.8, 1.55, 1.2], look: [0, 3.2, -12], fov: 56 };                            // the square from Main Street
const SQUP = { pos: [0.4, 0.7, -13.5], look: [0, 9, -3], fov: 62 };                              // from the square, looking up (toward the south: no sun in the lens)
const TOWER = { pos: [0.6, 8.3, -15.6], look: [0, 9.6, -22.8], fov: 30 };                        // the tower clock
const HOUSE = { pos: H(1.4, 1.55, 10.2), look: H(0, 2.4, 0), fov: 50, focus: H(0, 1.5, 1) };     // the family house from the fence
const WINCU = { pos: H(-1.45, 3.95, 2.0), look: H(-2.2, 4.0, 0.1), fov: 42 };                   // Max at his window
const PORCHCU = { pos: H(2.3, 1.4, 3.0), look: H(0.7, 1.3, 0.8), fov: 44 };                   // the porch step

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
  // the family house: the frontyard set, daylight, no Christmas, no snow, no night sky
  { const g = (await gl.loadAsync('/models/lib/set_frontyard.glb')).scene; g.position.set(FX, FY, 0); s.scene.add(g);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      if (/^(Xmas|Snow|SkyDome|PorchPost)/.test(o.name)) o.visible = false;
      if (o.isLight) o.intensity = 0;
      if (o.isMesh && o.material?.name === 'yard_ground') o.material.color?.set('#8fbf5a');
      if (o.isMesh && /^TreeLine/.test(o.name)) { o.material = o.material.clone(); o.material.color?.set('#4f8a45'); o.material.emissive?.set('#000000'); } });
    s.yard = g; }
  const L = s.lib, P = (k, d, o) => s.prim(k, d, o), clone = (name, n) => Array.from({ length: n }, () => { const o = L[name].clone(true); s.scene.add(o); return reg(o); });
  s.hats = [L.FloatHat, ...clone('FloatHat', 3)];
  s.thing = { Car: L.Car, bike: L.Bicycle, hat0: s.hats[0], hat1: s.hats[1], hat2: s.hats[2], hat3: s.hats[3], ...Object.fromEntries(['Suitcase', 'Crate', 'Skateboard', 'Ball', 'TrafficCone', 'Trolley', 'ShoppingBag', 'Newspaper', 'BalloonsRoot', 'IceCream'].map(n => [n, L[n]])) };
  // code-built glue props
  s.ropes = Array.from({ length: 22 }, () => P('cyl', [0.016, 0.016, 1], { color: '#C9A45C', rough: 0.9, visible: false }));
  s.letters = Array.from({ length: 7 }, () => P('box', [0.2, 0.004, 0.13], { color: '#FBF7EC', visible: false }));
  s.apples = Array.from({ length: 8 }, (_, i) => P('sphere', [0.065], { color: i % 3 ? '#D9372F' : '#7CC36A', rough: 0.35, visible: false }));
  // clouds: soft white clumps that hang over the square (Poppy's wish)
  s.clouds = [[CLOUD, 1.0], [[-10.5, 25.5, -20], 1.5], [[10, 24, -2], 1.3], [[-4, 26, 8], 1.6], [[7, 21, -20], 1.2]].map(([p, k], ci) => {
    const g = P('group', [], { pos: p });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, r = (i % 3 ? 1.5 : 0.6) * k; P('sphere', [(1.1 + 0.5 * hash(i + ci * 9)) * k], { color: '#ffffff', emissive: '#ffffff', ei: 0.35, rough: 1, cast: false, parent: g, pos: [r * cos(a) * 1.3, 0.35 * k * sin(i * 2.1), r * sin(a) * 0.8] }); }
    return g; });
  // the bakery: a table with three cakes on plates and a glue bottle
  s.table = P('group', [], { visible: false });
  P('box', [1.8, 0.06, 0.8], { color: '#F4EAD5', parent: s.table, pos: [0, 0.78, 0] }); for (const x of [-0.8, 0.8]) for (const z of [-0.32, 0.32]) P('cyl', [0.03, 0.03, 0.78], { color: '#8A5A3B', parent: s.table, pos: [x, 0.39, z] });
  s.cakes = [-0.55, 0, 0.55].map((x, i) => { const g = P('group', [], { parent: s.table, pos: [x, 0.81, 0] }); P('cyl', [0.2, 0.2, 0.02], { color: '#ffffff', rough: 0.3, parent: g });
    const cake = P('group', [], { parent: g }); P('cyl', [0.13, 0.13, 0.16], { color: ['#F7B8D2', '#7A4B2F', '#FFF1C9'][i], parent: cake, pos: [0, 0.09, 0] }); P('cyl', [0.135, 0.135, 0.035], { color: '#ffffff', parent: cake, pos: [0, 0.17, 0] }); P('sphere', [0.035], { color: '#D9372F', rough: 0.2, parent: cake, pos: [0, 0.21, 0] });
    g.cake = cake; return g; });
  s.glue = P('group', [], { visible: false }); P('cyl', [0.045, 0.05, 0.2], { color: '#ffffff', parent: s.glue }); P('cyl', [0.012, 0.03, 0.07], { color: '#F2A23A', parent: s.glue, pos: [0, 0.13, 0] });
  { const lab = s.label(s.glue, ['GLUE'], { w: 0.09, h: 0.05, bg: '#F2A23A', color: '#fff', font: 'bold 300px "DejaVu Sans", sans-serif' }); lab.position.set(0, 0, 0.051); }
  // a mailbox on the roof of Mr Pickle's shop
  s.roofBox = P('group', [], { pos: [PIK[0] + 1.6, 4.35, PIK[1] + 0.1] }); P('box', [0.5, 0.45, 0.62], { color: '#2F6FD6', rough: 0.4, parent: s.roofBox, pos: [0, 0.22, 0] }); P('cyl', [0.25, 0.25, 0.62], { color: '#2F6FD6', rough: 0.4, parent: s.roofBox, pos: [0, 0.45, 0], rot: [PI / 2, 0, 0] });
  P('box', [0.04, 0.32, 0.04], { color: '#D9372F', parent: s.roofBox, pos: [0.29, 0.55, 0.1] }); P('box', [0.04, 0.12, 0.2], { color: '#D9372F', parent: s.roofBox, pos: [0.29, 0.68, 0.2] });
  { const lab = s.label(s.roofBox, ['MAIL'], { w: 0.42, h: 0.14, bg: '#2F6FD6', color: '#fff' }); lab.position.set(0, 0.22, 0.312); }
  // a dog seatbelt on the bench by the fountain
  s.bench = P('group', [], { pos: [8.5, 0, -3.4] });
  P('box', [1.6, 0.06, 0.45], { color: '#9C6B43', parent: s.bench, pos: [0, 0.46, 0] }); P('box', [1.6, 0.4, 0.05], { color: '#9C6B43', parent: s.bench, pos: [0, 0.75, -0.2] });
  for (const x of [-0.7, 0.7]) P('box', [0.06, 0.46, 0.4], { color: '#3B3B3B', parent: s.bench, pos: [x, 0.23, 0] });
  s.belt = P('box', [0.05, 0.5, 0.012], { color: '#222222', visible: false }); s.buckle = P('box', [0.07, 0.05, 0.02], { color: '#C9CED6', metal: 0.8, rough: 0.3, visible: false });
  // the fountain's lid
  s.lid = P('group', [], { pos: [0, 0.62, -10] }); P('cyl', [2.62, 2.62, 0.12], { color: '#B86B3A', rough: 0.7, parent: s.lid }); P('cyl', [0.32, 0.32, 0.3], { color: '#8E4F28', parent: s.lid, pos: [0, 2.0, 0] });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; P('box', [0.12, 0.05, 2.5], { color: '#8E4F28', parent: s.lid, pos: [1.25 * sin(a), 0.08, 1.25 * cos(a)], rot: [0, a, 0] }); }
  // the town's sign by the town hall: the big line everybody reads, and the small line nobody reads
  s.sign = P('group', [], { pos: [SIGN[0], 0, SIGN[1]], rot: [0, -0.35, 0] });
  for (const x of [-0.95, 0.95]) P('cyl', [0.05, 0.05, 2.6], { color: '#3B3B3B', parent: s.sign, pos: [x, 1.3, 0] });
  { const b = P('box', [2.3, 1.3, 0.08], { color: '#1E4F3A', parent: s.sign, pos: [0, 1.95, 0] });
    s.label(b, ['AT NOON,', 'EVERYTHING', 'FALLS UP'], { w: 2.1, h: 0.84, color: '#ffffff', font: 'bold 150px "DejaVu Sans", sans-serif' }).position.set(0, 0.2, 0.042);
    s.signSmall = s.label(b, ['...except what', 'you\'re holding.'], { w: 0.9, h: 0.27, color: '#F2D06B', font: 'italic bold 96px "DejaVu Sans", sans-serif' }); s.signSmall.position.set(0, -0.47, 0.042); }
  // the family house: Grandma's long rope, the clock in the hall window, a trampoline, a ladder
  s.post = P('cyl', [0.07, 0.08, 1.0], { color: '#8A5A3B', rough: 0.8, pos: H(1.35, 0.5, 0.45) }); P('sphere', [0.085], { color: '#6E4630', parent: s.post, pos: [0, 0.5, 0] });
  s.coil = P('group', [], { pos: H(1.5, 0.02, 0.9), visible: false }); for (let i = 0; i < 5; i++) P('cyl', [0.3 - i * 0.02, 0.3 - i * 0.02, 0.035], { color: '#C9A45C', rough: 0.9, parent: s.coil, pos: [0, 0.035 * i, 0] });
  s.hallClock = P('group', [], { pos: H(1.15, 1.85, 0.08) }); P('box', [0.62, 0.32, 0.08], { color: '#202020', parent: s.hallClock });
  s.clockFace = ['12:10', '12:00', '11:58', '11:59'].map(tx => { const m = s.label(s.hallClock, [tx], { w: 0.56, h: 0.26, bg: '#111111', color: '#FF4A3A', emissive: 0.9, font: 'bold 190px "DejaVu Sans Mono", monospace' }); m.position.set(0, 0, 0.045); m.visible = false; reg(m); return m; });
  s.tramp = P('group', [], { pos: H(-3.4, 0, 4.4), visible: false }); P('cyl', [0.95, 0.95, 0.04], { color: '#222222', parent: s.tramp, pos: [0, 0.5, 0] }); P('cyl', [1.02, 1.02, 0.08], { color: '#2F6FD6', parent: s.tramp, pos: [0, 0.5, 0] });
  for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + 0.4; P('cyl', [0.03, 0.03, 0.5], { color: '#999999', parent: s.tramp, pos: [0.9 * sin(a), 0.25, 0.9 * cos(a)] }); }
  s.ladder = P('group', [], { pos: H(3.0, 0, 3.2), visible: false }); for (const x of [-0.22, 0.22]) P('box', [0.05, 4.2, 0.05], { color: '#C8A26A', parent: s.ladder, pos: [x, 2.1, 0] }); for (let i = 0; i < 12; i++) P('box', [0.44, 0.04, 0.04], { color: '#C8A26A', parent: s.ladder, pos: [0, 0.3 + i * 0.33, 0] });
  s.box = P('group', [], { pos: H(0.9, 0, 6.5), visible: false }); P('box', [0.7, 0.55, 0.6], { color: '#C9A06B', rough: 0.9, parent: s.box, pos: [0, 0.27, 0] });
  { const lab = s.label(s.box, ['TO: THE SKY'], { w: 0.5, h: 0.14, bg: '#ffffff', color: '#111', font: 'bold 110px "DejaVu Sans", sans-serif' }); lab.position.set(0, 0.32, 0.302); }
  s.stamp = P('box', [0.12, 0.14, 0.01], { color: '#D9372F', parent: s.box, pos: [0.22, 0.45, 0.305] });
  // ---- DETAIL PASS (Mads 12 Dec: "a distinct lack in details"): a town where everything is tied down, junk that fell up years ago, a lived-in yard
  const ROPE = '#C9A45C', rp = (a, b, r = 1, parent) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length(); const o = P('cyl', [0.018 * r, 0.018 * r, len], { color: ROPE, rough: 0.9, parent }); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
  const peg = (x, z, parent) => P('cyl', [0.03, 0.02, 0.16], { color: '#6E4630', parent, pos: [x, 0.06, z] });
  const strap = (x, z, h, r, parent) => { for (const a of [0.7, -0.7]) rp([x - r * cos(a), 0.05, z - r * sin(a)], [x + r * cos(a), h, z + r * sin(a)], 1, parent); rp([x - r - 0.25, 0.02, z], [x - r, h * 0.6, z], 1, parent); peg(x - r - 0.25, z, parent); rp([x + r + 0.25, 0.02, z], [x + r, h * 0.6, z], 1, parent); peg(x + r + 0.25, z, parent); };
  const note = (parent, lines, pos, rotY = 0, o = {}) => { const b = P('box', [o.w ?? 0.5, o.h ?? 0.62, 0.015], { color: o.bg ?? '#F6E27A', parent, pos, rot: [0, rotY, o.tilt ?? 0.04] }); s.label(b, lines, { w: (o.w ?? 0.5) - 0.06, h: (o.h ?? 0.62) - 0.08, color: o.color ?? '#2A2A2A', font: o.font ?? 'bold 150px "DejaVu Sans", sans-serif' }).position.set(0, 0, 0.009); return b; };
  // the town: straps on every bin and planter, ropes on benches and postboxes, notices on the lamp posts and shop walls
  s.townDress = P('group', []);
  for (const [x, z] of [[-1.8, 4.2], [6.0, -4.2], [-8.3, -4.3], [-6.9, -12], [6.9, -9], [24.6, 4.2], [-24.6, -4.2]]) strap(x, z, 0.82, 0.27, s.townDress);
  for (const [x, z] of [[8.6, -4.25], [14.4, -4.25], [-6.9, -15.5], [6.9, -12.3], [-3.0, -19.6], [3.0, -19.6]]) { rp([x - 0.75, 0.44, z + 0.31], [x + 0.75, 0.44, z + 0.31], 1.2, s.townDress); rp([x - 0.75, 0.44, z + 0.31], [x - 1.0, 0.02, z + 0.5], 1, s.townDress); peg(x - 1.0, z + 0.5, s.townDress); rp([x + 0.75, 0.44, z + 0.31], [x + 1.0, 0.02, z + 0.5], 1, s.townDress); peg(x + 1.0, z + 0.5, s.townDress); }
  for (const [x, z, ry] of [[-3.2, 4.1, PI], [3.4, 4.1, PI], [-3.6, -7.3, PI / 2], [-2.6, -13.2, 0.6], [2.6, -7.0, -0.5]]) { const lx = 0.7 * cos(ry), lz = -0.7 * sin(ry); for (const k of [-1, 1]) { rp([x + k * lx, 0.1, z + k * lz], [x + k * lx * 1.5, 0.02, z + k * lz * 1.5 + 0.3], 1.2, s.townDress); peg(x + k * lx * 1.5, z + k * lz * 1.5 + 0.3, s.townDress); } }
  for (const [x, z] of [[-7.9, -11.6], [15.9, 3.3]]) { for (const y of [0.35, 0.8]) { const ring = P('cyl', [0.3, 0.3, 0.04], { color: '#8C8F96', metal: 0.7, rough: 0.35, parent: s.townDress, pos: [x, y, z] }); } rp([x + 0.3, 0.5, z], [x + 0.9, 0.02, z + 0.2], 1.4, s.townDress); peg(x + 0.9, z + 0.2, s.townDress); }
  const NOTES = [['NOON:', 'HOLD ON!'], ['TIE IT', 'DOWN'], ['11:59 =', 'GO INSIDE'], ['NOON:', 'HOLD ON!']];
  [[-6.6, -6.4], [6.6, -6.4], [-6.6, -18.6], [6.6, -18.6], [-10, 3.0], [0, 3.0], [10, 3.0], [-14, -3.0], [14, -3.0]].forEach(([x, z], i) => note(s.townDress, NOTES[i % 4], [x, 1.85, z + (z > 0 ? -0.09 : 0.09)], z > 0 ? PI : 0, { tilt: 0.05 * (i % 2 ? 1 : -1) }));
  note(s.townDress, ['LOST: CAR', 'last seen:', 'GOING UP'], [PIK[0] - 2.1, 1.75, -5.13], 0, { w: 0.62, h: 0.78, bg: '#FFFFFF', font: 'bold 120px "DejaVu Sans", sans-serif' });
  note(s.townDress, ['HAT GONE?', 'LOOK UP'], [BAK[0] - 2.6, 1.9, -5.13], 0, { w: 0.6, h: 0.5, bg: '#FFFFFF' });
  note(s.townDress, ['GLUE', 'SALE!'], [BAK[0] + 2.3, 1.9, -5.13], 0, { w: 0.5, h: 0.5, bg: '#F2A23A', color: '#fff' });
  // café tables in front of the bakery: chairs tied to the tables, the tables tied to the ground
  for (const [x, z] of [[13.9, -3.7], [15.6, -2.4]]) { const t = P('group', [], { parent: s.townDress, pos: [x, 0, z] }); P('cyl', [0.4, 0.4, 0.04], { color: '#FFFFFF', parent: t, pos: [0, 0.74, 0] }); P('cyl', [0.04, 0.04, 0.72], { color: '#555555', parent: t, pos: [0, 0.36, 0] });
    for (const a of [0.4, 0.4 + PI]) { const c = P('group', [], { parent: t, pos: [0.65 * cos(a), 0, 0.65 * sin(a)], rot: [0, -a + PI / 2, 0] }); P('box', [0.4, 0.04, 0.4], { color: '#E58FA8', parent: c, pos: [0, 0.45, 0] }); P('box', [0.4, 0.42, 0.04], { color: '#E58FA8', parent: c, pos: [0, 0.68, -0.19] }); for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) P('cyl', [0.02, 0.02, 0.45], { color: '#555555', parent: c, pos: [lx, 0.22, lz] }); rp([0, 0.72, 0].map((v, i) => v), [0.65 * cos(a) * 0.8, 0.5, 0.65 * sin(a) * 0.8], 1, t); }
    rp([0, 0.1, 0], [0.5, 0.02, 0.5], 1.3, t); peg(0.5, 0.5, t); }
  // junk that fell up years ago and never came back: it drifts over the square in every sky shot
  s.junk = [];
  const J = (pos, build) => { const g = P('group', [], { pos }); build(g); g.base = pos; g.scale.setScalar(1.4); s.rest.get(g).s.setScalar(1.4); s.junk.push(g); return g; };
  J([-2.6, 18.6, -5.2], g => { P('box', [0.9, 0.35, 0.8], { color: '#7A4B8C', parent: g }); P('box', [0.9, 0.7, 0.2], { color: '#7A4B8C', parent: g, pos: [0, 0.45, -0.3] }); for (const x of [-0.5, 0.5]) P('box', [0.15, 0.45, 0.8], { color: '#6A3B7C', parent: g, pos: [x, 0.25, 0] }); });
  J([3.0, 19.6, -8.5], g => { P('cyl', [0.02, 1.2, 0.5], { color: '#D9372F', parent: g, pos: [0, 0.6, 0] }); P('cyl', [0.02, 0.02, 1.4], { color: '#333333', parent: g, pos: [0, 0.1, 0] }); });
  J([-2.2, 16.4, -9.8], g => { P('box', [1.5, 0.5, 0.7], { color: '#FFFFFF', rough: 0.25, parent: g }); P('box', [1.3, 0.06, 0.5], { color: '#8FD3F4', parent: g, pos: [0, 0.23, 0] }); P('sphere', [0.12], { color: '#F2D06B', parent: g, pos: [0.3, 0.32, 0] }); });
  J([2.8, 21.5, -10.5], g => { P('box', [1.9, 0.45, 0.8], { color: '#3F8F86', parent: g }); P('box', [1.9, 0.6, 0.22], { color: '#3F8F86', parent: g, pos: [0, 0.45, -0.3] }); });
  J([2.4, 15.4, -6.0], g => { P('cyl', [0.25, 0.18, 0.4], { color: '#2F6FD6', metal: 0.3, parent: g }); });
  J([-1.8, 15.0, -4.5], g => { P('sphere', [0.35], { color: '#FFD23F', parent: g }); P('sphere', [0.22], { color: '#FFD23F', parent: g, pos: [0.25, 0.32, 0] }); P('box', [0.16, 0.06, 0.12], { color: '#F28C28', parent: g, pos: [0.47, 0.3, 0] }); });
  J([-3.6, 21, -8], g => { P('cyl', [0.05, 0.05, 0.8], { color: '#B8A070', parent: g }); P('cyl', [0.18, 0.35, 0.35], { color: '#FFF1C9', parent: g, pos: [0, 0.5, 0] }); });
  J([1.2, 14, -11.5], g => { P('box', [0.5, 0.05, 0.5], { color: '#F2B134', parent: g }); P('box', [0.5, 0.5, 0.05], { color: '#F2B134', parent: g, pos: [0, 0.25, -0.23] }); });
  J([-0.9, 20.2, -4.2], g => { P('box', [0.6, 0.06, 0.6], { color: '#E8D7B5', parent: g }); s.label(P('box', [0.01, 0.01, 0.01], { parent: g, pos: [0, 0.04, 0], rot: [-PI / 2, 0, 0] }), ['PIZZA'], { w: 0.5, h: 0.2, color: '#D9372F' }); });
  J([4.2, 18.4, -6.5], g => { P('sphere', [0.3], { color: '#BFE0F0', rough: 0.1, parent: g }); P('sphere', [0.08], { color: '#F28C28', parent: g, pos: [0.05, -0.05, 0.1] }); });
  J([-4.5, 14, -6.5], g => { P('box', [0.5, 0.7, 0.35], { color: '#8A5A3B', parent: g }); P('box', [0.5, 0.05, 0.35], { color: '#5A3A2B', parent: g, pos: [0, 0.36, 0] }); });
  // the family yard: flower bed, window boxes, curtains, a tied-down washing line, garden chairs, a gnome, a birdhouse, a bike roped to the fence
  s.yardDress = P('group', [], { pos: [FX, FY, 0] });
  const Y = (k, d, o = {}) => P(k, d, { ...o, parent: s.yardDress });
  Y('box', [2.6, 0.18, 0.5], { color: '#6B4A33', pos: [-2.6, 0.09, 0.4] }); for (let i = 0; i < 11; i++) Y('sphere', [0.12 + 0.04 * hash(i)], { color: ['#E8577A', '#F2B134', '#FFFFFF', '#9C6ADE', '#E8577A'][i % 5], pos: [-3.8 + i * 0.24, 0.3 + 0.08 * hash(i + 3), 0.32 + 0.16 * hash(i + 7)] });
  for (const x of [-2.2, 2.2]) { Y('box', [1.1, 0.2, 0.25], { color: '#B98552', pos: [x, 3.33, 0.16] }); for (let i = 0; i < 5; i++) Y('sphere', [0.1], { color: ['#E8577A', '#FFFFFF', '#F2B134'][i % 3], pos: [x - 0.4 + i * 0.2, 3.5, 0.16] }); }
  for (const x of [0, 2.2]) for (const k of [-1, 1]) Y('box', [0.28, 1.05, 0.03], { color: x ? '#E58FA8' : '#8FD3F4', pos: [x + k * 0.36, 4.02, -0.06] });
  for (const x of [-2.6, 2.6]) for (const k of [-1, 1]) Y('box', [0.26, 1.0, 0.03], { color: '#F2D06B', pos: [x + k * 0.34, 1.52, -0.06] });
  Y('cyl', [0.22, 0.17, 0.4], { color: '#C0653A', pos: [-0.95, 0.2, 0.35] }); Y('sphere', [0.3], { color: '#4F8A45', pos: [-0.95, 0.55, 0.35] }); rp([-1.17, 0.3, 0.35], [-1.35, 0.02, 0.7], 1, s.yardDress); peg(-1.35, 0.7, s.yardDress);
  // washing line (every sock pegged AND tied)
  for (const x of [-6.6, -3.4]) Y('cyl', [0.04, 0.04, 2.0], { color: '#9AA0A8', pos: [x, 1.0, 3.0] }); rp([-6.6, 1.9, 3.0], [-3.4, 1.9, 3.0], 0.8, s.yardDress);
  [['#E8577A', 0.5, 0.6], ['#FFFFFF', 0.3, 0.4], ['#2F6FD6', 0.55, 0.65], ['#F2B134', 0.18, 0.35], ['#9C6ADE', 0.18, 0.35], ['#3F8F86', 0.45, 0.5]].forEach(([c, w, h], i) => { const x = -6.2 + i * 0.52; Y('box', [w, h, 0.03], { color: c, pos: [x, 1.88 - h / 2, 3.0], rot: [0, 0, 0.04 * (i % 2 ? 1 : -1)] }); rp([x, 1.88 - h, 3.0], [x + 0.1, 0.02, 3.35], 0.6, s.yardDress); });
  // garden chairs + table, roped to pegs
  for (const [x, z, r] of [[-5.6, 6.2, 0.5], [-4.4, 6.6, -0.6]]) { Y('box', [0.5, 0.05, 0.5], { color: '#FFFFFF', pos: [x, 0.45, z], rot: [0, r, 0] }); Y('box', [0.5, 0.5, 0.05], { color: '#FFFFFF', pos: [x - 0.22 * sin(r), 0.7, z - 0.22 * cos(r)], rot: [0, r, 0] }); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) Y('cyl', [0.02, 0.02, 0.45], { color: '#DDDDDD', pos: [x + a, 0.22, z + b] }); rp([x, 0.45, z], [x + 0.4, 0.02, z + 0.5], 1, s.yardDress); peg(x + 0.4, z + 0.5, s.yardDress); }
  Y('cyl', [0.45, 0.45, 0.04], { color: '#FFFFFF', pos: [-5.0, 0.72, 7.2] }); Y('cyl', [0.04, 0.04, 0.7], { color: '#DDDDDD', pos: [-5.0, 0.36, 7.2] }); rp([-5.0, 0.1, 7.2], [-4.4, 0.02, 7.6], 1, s.yardDress); peg(-4.4, 7.6, s.yardDress);
  // gnome (tied), birdhouse, bird bath
  Y('cyl', [0.1, 0.14, 0.3], { color: '#2F6FD6', pos: [2.2, 0.15, 5.2] }); Y('sphere', [0.09], { color: '#F5D3B5', pos: [2.2, 0.36, 5.2] }); Y('sphere', [0.08], { color: '#FFFFFF', pos: [2.2, 0.3, 5.27] }); Y('cyl', [0.0, 0.11, 0.28], { color: '#D9372F', pos: [2.2, 0.56, 5.2] }); rp([2.2, 0.2, 5.2], [2.6, 0.02, 5.5], 0.8, s.yardDress); peg(2.6, 5.5, s.yardDress);
  Y('cyl', [0.04, 0.04, 1.8], { color: '#8A5A3B', pos: [5.6, 0.9, 4.0] }); Y('box', [0.35, 0.35, 0.35], { color: '#E58FA8', pos: [5.6, 1.95, 4.0] }); Y('cyl', [0.0, 0.32, 0.25], { color: '#3F8F86', pos: [5.6, 2.25, 4.0] }); Y('cyl', [0.06, 0.06, 0.02], { color: '#222222', pos: [5.6, 1.98, 4.18], rot: [PI / 2, 0, 0] });
  Y('cyl', [0.08, 0.12, 0.7], { color: '#C8C2B5', pos: [-1.8, 0.35, 5.4] }); Y('cyl', [0.42, 0.3, 0.12], { color: '#C8C2B5', pos: [-1.8, 0.76, 5.4] }); Y('cyl', [0.36, 0.36, 0.02], { color: '#8FD3F4', pos: [-1.8, 0.82, 5.4] });
  // a sandbox with a bucket and spade, the spade tied to the bucket
  Y('box', [1.3, 0.16, 1.3], { color: '#B98552', pos: [4.2, 0.08, 6.6] }); Y('box', [1.15, 0.12, 1.15], { color: '#F2DFA6', pos: [4.2, 0.1, 6.6] }); Y('cyl', [0.12, 0.09, 0.18], { color: '#D9372F', pos: [4.0, 0.25, 6.5] }); Y('box', [0.05, 0.35, 0.03], { color: '#2F6FD6', pos: [4.35, 0.3, 6.7], rot: [0, 0, 0.5] });
  // the neighbour's things over the fence: the yard is not the only one tied down
  rp([6.5, 0.4, 8.36], [6.5, 3.4, 9.6], 0.8, s.yardDress);

  s.townDress.visible = true;
  s.fill = s.addLight('point', { color: '#fff4e0', distance: 14, pos: H(0, 3, 6) });
}

// ---- the clock: every beat inherits the time of the beat before it
const hourOf = t => +t.split(':')[0] + +t.split(':')[1] / 60;
function clockNow(b, c) {
  let cur = b._clock0 || '11:55', prev = cur, since = 9;
  for (const [a, text] of Array.isArray(b.clock) ? b.clock : b.clock ? [[0, b.clock]] : []) { const ta = W(c, a); if (c.t >= ta) { prev = cur; cur = text; since = c.t - ta; } }
  return lerp(hourOf(prev.slice(0, 5)), hourOf(cur.slice(0, 5)), easeOut(sat(since / 0.14)));
}
export function base(s, c) {
  const b = BEAT[c.id];
  for (const n of ALL) s[n].hide();
  s.nRope = 0;
  life.townAmbient(s, c.T, { wind: 0.25, hour: clockNow(b, c), fountain: b.lid ? 0 : 1 });
  const h = b.wide ? 34 : 14; Object.assign(s.key.shadow.camera, { left: -h, right: h, top: h, bottom: -h }); s.key.shadow.camera.updateProjectionMatrix(); s.fx.dof = !b.wide && !b.sharp;
  s.lid.visible = !!b.lid; s.lib.NetRoot.visible = false;
  for (const m of s.clockFace) m.visible = false; if (b.hall != null) s.clockFace[b.hall].visible = true;
  s.fill.intensity = b.home ? 18 : 0;
  for (const o of [...s.ropes, ...s.letters, ...s.apples, s.table, s.glue, s.tramp, s.ladder, s.box, s.coil, s.belt, s.buckle]) o.visible = false;
  s.coil.scale.setScalar(1); s.clouds[0].position.set(...CLOUD); s.post.visible = !!b.home;
  s.junk.forEach((g, i) => { const T = c.T + i * 7; g.position.set(g.base[0] + 0.3 * sin(T * 0.21), g.base[1] + 0.25 * sin(T * 0.37), g.base[2] + 0.3 * cos(T * 0.17)); g.rotation.set(0.4 * sin(T * 0.13 + i), T * 0.12 + i, 0.3 * sin(T * 0.19)); });
}

// ---- helpers
const put = (s, n, x, z, f = 0, y = 0) => { s[n].group.visible = true; return s[n].at(x, z, f, y); };
const putH = (s, n, x, z, f = 0, y = 0) => put(s, n, FX + x, z, f, FY + y);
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
// Somebody holds on with one hand while the body floats up like a flag (dec05b).  o: side, R, g, yaw, ex, free, up, tight
function hold(s, c, n, P, o = {}) {
  const ch = s[n], g = o.g ?? 1, k = smooth(g), sd = ch.seed, side = o.side ?? 1, T = c.T, tight = o.tight ?? 0;
  const sway = k * (5 * sin(T * 0.9 + sd * 9) + 3 * sin(T * 1.7 + sd * 4)) * (1 - 0.7 * tight), R = (o.R ?? 65) * k * (1 - 0.35 * tight) + sway, out = Math.min(174, 92 + R), kick = k * 16 * sin(T * 2.1 + sd * 7);
  ch.group.visible = true; ch.group.position.set(P[0], 0, P[2]); ch.group.rotation.set(rad(k * 6 * sin(T * 0.6 + sd * 5)), rad(o.yaw ?? 0), rad(side * R), 'YXZ');
  const grip = [0, out, 0], free = o.free ?? [14 + 22 * k * sin(T * 1.3 + sd * 3), 24 + 46 * k + 12 * k * sin(T * 1.1 + sd), 0];
  ch.pose({ legL: kick, legR: -kick * 0.8 + 8 * k, torso: [0, 0, 0], head: [(o.up ?? 4) * k, 0, side * 0.45 * R], armR: side > 0 ? grip : free, armL: side > 0 ? free : grip });
  ch.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', ...(o.ex || {}) });
  grab(s, ch, P, side > 0 ? 'R' : 'L');
  if (g < 0.25) ch.group.position.y = lerp(0, ch.group.position.y, sat(g * 4));
  return ch;
}
// Somebody floats straight up on a rope like a balloon.  A = where the rope is tied.  o: len, lean, dir, g, yaw, ex, ground [x, z], limp
function tie(s, c, n, A, o = {}) {
  const ch = s[n], g = smooth(o.g ?? 1), sd = ch.seed, T = c.T, L = o.len ?? 1.6;
  const a = rad((o.lean ?? 12) + 5 * sin(T * 0.7 + sd * 8)), d = rad((o.dir ?? 90) + 12 * sin(T * 0.45 + sd * 5));
  const top = [A[0] + L * sin(a) * sin(d), A[1] + L * cos(a) + 0.05 * sin(T * 1.6 + sd * 3), A[2] + L * sin(a) * cos(d)];
  const gx = o.ground ?? [A[0] + 0.55 * sin(d), A[2] + 0.55 * cos(d)], P = mix3([gx[0], ch.height * 0.5, gx[1]], top, g);
  fl(s, n, P, (o.yaw ?? 0) + g * 14 * sin(T * 0.5 + sd * 6), g * 8 * sin(T * 0.8 + sd), -g * (a * 180 / PI) * 0.7 * sin(d));
  const w = g * sin(T * 2.3 + sd * 7) * (1 - (o.limp ?? 0));
  ch.pose({ armL: [10 * w, 14 + 70 * g + 14 * w, 0], armR: [-10 * w, 14 + 70 * g - 14 * w, 0], legL: 22 * w, legR: -22 * w, head: [(o.up ?? 0) * g, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', ...(o.ex || {}) });
  if (g > 0.03) rope(s, A, [P[0], P[1] - 0.03, P[2]]);
  return ch;
}
// a thing that FALLS UP: it starts at rest and accelerates up, tumbling; u = seconds since it let go (u < 0: still on the ground)
function fallUp(s, c, o, rest, u, sd = 0, sc = 1, acc = 3.2) {
  const v = Math.max(0, u), y = rest[1] + 0.5 * acc * v * v + (v > 0 ? 0.3 * v : 0);
  return show(o, [rest[0] + 0.4 * v * sin(sd * 5), y, rest[2] + 0.4 * v * cos(sd * 3)], [v * (1.5 + hash(sd) * 2), sd + v * 1.2, v * 0.8 * sin(sd * 7)], sc);
}
function dogAt(s, c, p, heading, o = {}) {
  const d = s.lib.DogRoot; life.dog(s.lib, c.T, { at: p, heading, excited: o.excited ?? 0.9, dist: o.paddle ? c.T * 0.45 : null, sit: o.sit ?? 0 });
  d.visible = true; d.rotation.x = o.rx ?? 0; d.rotation.z = o.rz ?? 0; d.scale.setScalar(o.sc ?? 1.15); return d;
}

// background townspeople strolling (the town is never empty): [name, path [[x,z]...], speed, offset]
function extras(s, c, list) { for (const [n, path, sp, off] of list) { const ch = s[n]; ch.group.visible = true; life.stroll(ch, c.T, path, { speed: sp ?? 1.1, offset: off ?? 0 }); } }
const SIDEN = [[-22, -3.4], [22, -3.4]], SIDES = [[22, 3.4], [-22, 3.4]];
// ---- the town at noon: who holds on to what (from dec05b's square, re-used)
const SQ = {
  builder: { k: 'hold', P: [-1.75, 0.62, -8.35], side: 1, R: 150, yaw: 10 }, jogger: { k: 'hold', P: [1.75, 0.62, -8.35], side: -1, R: 118, yaw: -10 },
  boss: { k: 'tie', A: [0.25, 0.62, -7.65], len: 1.45, lean: 10, dir: 200 },
  grandpa: { k: 'hold', P: [3.35, 0.98, -6.75], side: -1, R: 105, yaw: -20 },
  baker: { k: 'tie', A: [-3.6, 0.55, -7.0], len: 1.7, lean: 20, dir: -40 }, teen: { k: 'tie', A: [-3.6, 0.55, -7.8], len: 2.8, lean: 13, dir: 200 },
  officer: { k: 'hold', P: [-6.6, 1.5, -6.4], side: 1, R: 110, yaw: 25 },
  florist: { k: 'hold', P: [6.6, 1.2, -6.4], side: -1, R: 100, yaw: -90 }, postie: { k: 'hold', P: [6.6, 2.3, -6.4], side: 1, R: 112, yaw: -90 },
  fishmonger: { k: 'tie', A: [4.3, 1.0, -12.2], len: 1.6, lean: 20, dir: -90 }, artist: { k: 'tie', A: [0.7, 0.62, -12.3], len: 1.9, lean: 14, dir: 40 },
  dad: { k: 'hold', P: [-4, 1.4, -13.4], side: 1, R: 112, yaw: 15 }, kid_afro: { k: 'tie', A: [-4.4, 0.9, -13.1], len: 1.3, lean: 16, dir: 70 },
  pickle: { k: 'hold', P: [4, 1.2, -13.4], side: -1, R: 108, yaw: -15 }, kid_backpack: { k: 'tie', A: [4, 0.9, -13.4], len: 2.3, lean: 12, dir: 20 },
};
function square(s, c, g = 1, o = {}) {
  for (const [n, d] of Object.entries(SQ)) {
    if (o.skip?.includes(n)) continue; const ex = o.ex ? { ex: o.ex } : {};
    const ch = d.k === 'hold' ? hold(s, c, n, d.P, { ...d, g, up: o.up, tight: o.tight, ...ex }) : tie(s, c, n, d.A, { ...d, g, up: o.up, limp: o.tight, ...ex });
    o.each?.(ch, n);
  }
}
// the things nobody held on to fall up from the square, one after another (u0 = seconds into the minute when the first one goes)
const LOOSE = [['hat1', [3.2, 1.3, -6.9]], ['Ball', [-0.9, 0.12, -6.3]], ['hat2', [-1.2, 0.02, -5.9]], ['Skateboard', [1.5, 0.03, -5.6]], ['TrafficCone', [-2.7, 0, -5.4]], ['ShoppingBag', [-4.4, 0, -8.6]], ['bike', [2.3, 0, -4.9]], ['Suitcase', [-5.4, 0, -11.5]], ['Trolley', [5.6, 0, -11.2]], ['hat3', [0.6, 0.0, -12.8]]];
function sky(s, c, u, o = {}) {
  LOOSE.forEach(([k, rest], i) => { if (!o.skip?.includes(k)) fallUp(s, c, s.thing[k], rest, u - 0.12 * i - (o.delay ?? 0), i + 1, k.startsWith('hat') ? 1.3 : 1); });
  s.apples.forEach((a, i) => fallUp(s, c, a, [4.35 + 0.16 * (i % 3), 1.08, -13.5 + 0.14 * i], u - 0.3 - 0.07 * i, i + 20));
}
// noon in the town: g ramps the people up, u = seconds since 12:00 for the loose things
const noon = (s, c, g, u, o = {}) => { square(s, c, g, o.sq || {}); sky(s, c, u, o.sk || {}); };
// the car that fell up years ago, stuck in a high cloud
const carUp = (s, c, p = [-8.4, 22.6, -15.6]) => show(s.thing.Car, [p[0] + 0.2 * sin(c.T * 0.4), p[1] + 0.15 * sin(c.T * 0.7), p[2]], [0.5 + 0.06 * sin(c.T * 0.5), 0.8 + 0.1 * c.T, 2.6 + 0.05 * sin(c.T * 0.9)], 1);

// ---- the family
// Max leaning out of his window (legs folded back into the house).  o: ex, look, lean
function maxWindow(s, c, o = {}) {
  const ch = putH(s, 'kid', WIN[0] - FX, 0.0, 0, WIN[1] - 0.55); life.idle(ch, c.T, { mood: o.mood ?? 'calm' });
  ch.pose({ legL: -95, legR: -95, torso: [o.lean ?? 18, 0, 0], armL: [70, -10, 0], armR: [70, -10, 0], ...(o.pose || {}) }).expr({ eyes: 'open', brows: 'neutral', mouth: 'flat', ...(o.ex || {}) });
  if (o.look) life.lookAt(ch, o.look, 0.9);
  return ch;
}
function poppyAir(s, c, P, o = {}) {
  const T = c.T, f = o.fear ?? 0.3, ch = fl(s, 'girl', [P[0], P[1] + 0.05 * sin(T * 1.4), P[2]], o.yaw ?? 0, (o.pitch ?? 0) + 6 * sin(T * 0.9), (o.roll ?? 0) + 8 * sin(T * 0.7));
  const w = sin(T * (3 + 6 * f));
  ch.pose({ armL: [20 + 30 * f + 26 * w * f, 50 + 30 * f, 0], armR: [20 + 30 * f - 26 * w * f, 50 + 30 * f, 0], legL: 26 * w * f, legR: -26 * w * f, ...(o.pose || {}) }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', ...(o.ex || {}) });
  return ch;
}
// Max and Poppy hand in hand in the air.  P = the point between them; o: ex, exG, rope (where Max's rope goes), reach (Poppy's free arm up)
function pair(s, c, P, yaw = 0, o = {}) {
  const T = c.T, r = rad(yaw), bob = 0.05 * sin(T * 1.3), at = (dx, dy) => [P[0] + dx * cos(r), P[1] + dy + bob, P[2] - dx * sin(r)];
  const m = fl(s, 'kid', at(-0.3, -0.1), yaw + 10, 8 * sin(T * 0.8), -18 + 5 * sin(T * 0.6));
  m.pose({ armR: [20, 60, 0], armL: [150, 30, 0], legL: 14 * sin(T * 2), legR: -14 * sin(T * 2), head: [-8, 18, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'grin', ...(o.ex || {}) });
  const p = fl(s, 'girl', at(0.3, 0.12), yaw - 10, 8 * sin(T * 0.9 + 1), 18 - 5 * sin(T * 0.7));
  p.pose({ armL: [20, 60, 0], armR: o.reach ? [175, 25, 0] : [40, 40, 0], legL: -14 * sin(T * 2.2), legR: 14 * sin(T * 2.2), head: [-14, -10, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open', ...(o.exG || {}) });
  if (o.rope) rope(s, handPos(s, m, 'L').toArray(), o.rope);
  return [m, p];
}
// the yard: house clock, Mum on the step, Grandma with her coil, Poppy playing.  Every call returns nothing; pick who is there.
function yard(s, c, o = {}) {
  if (o.mum) { const m = putH(s, 'mum', PORCH[0] - FX, PORCH[2], o.mum.f ?? 8); life.idle(m, c.T, { mood: 'calm' }); m.expr({ eyes: 'open', brows: 'angry', mouth: 'flat', ...(o.mum.ex || {}) }); if (o.mum.pose) m.pose(o.mum.pose); }
  if (o.gran) { const g = putH(s, 'grandma', o.gran.x ?? 1.6, o.gran.z ?? 1.2, o.gran.f ?? -10); life.idle(g, c.T, { mood: 'happy' }); g.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', ...(o.gran.ex || {}) }); if (o.gran.pose) g.pose(o.gran.pose); }
  if (o.kite) { const k = s.lib.KiteRoot, T = c.T; show(k, [FENCE[0] + 0.6 + 0.2 * sin(T * 1.3), 3.2 + 0.25 * sin(T * 0.9), FENCE[2] + 0.8], [0.2 * sin(T * 1.1), -0.4, 0.25 * sin(T * 1.7)], 1.1); rope(s, FENCE, [k.position.x, k.position.y - 0.4, k.position.z], 0.5); }
}
// Grandma's rope belt: a rope around her waist with the long end running to a point
function belt(s, ch, to) { const m = mid(s, ch); const w = [m[0], m[1] - 0.12, m[2] + 0.02]; rope(s, [w[0] - 0.2, w[1], w[2] + 0.16], [w[0] + 0.2, w[1], w[2] + 0.16], 1.6); if (to) rope(s, [w[0] + 0.15, w[1], w[2] + 0.1], to, 1.2); }

export const beats = [
  // 1 ─ HOOK: noon, the town falls up
  { id: 'hook', line: 'L01', clock: '12:00', music: 'float', pad: [0.02, 0.05], wide: true, cutAt: ['w:for-0.05', 'w:and-0.05'],
    shots: [SQW, { pos: [2.6, 1.0, -4.6], look: [0.6, 2.2, -8.6], fov: 50 }, SQUP],
    sfx: [{ at: 0, name: 'ding', gain: 0.6 }, { at: 0.05, name: 'shimmer', gain: 0.5 }, { at: 'w:flips', name: 'whoosh', gain: 0.5 }, { at: 'w:falls', name: 'boing', gain: 0.4 }, { at: 'w:never', name: 'whoosh', gain: 0.3 }],
    act(s, c) { const g = smooth(seg(c.t, 0, 1.2)); noon(s, c, 0.35 + 0.65 * g, c.t + 0.3); carUp(s, c); } },
  // 2 ─ 11:59: the whole town gets ready
  { id: 'ready', line: 'L02', clock: '11:59', pad: NP, sharp: true, cutAt: ['w:the-0.05'],
    shots: [{ pos: [2.9, 1.35, -3.4], look: [1.5, 0.95, -8.2], fov: 56 }, TOWER],
    sfx: [...[0.1, 0.3, 0.5, 0.7, 0.9, 1.1].map(at => ({ at, name: 'step', gain: 0.5 })), { at: 'w:ready', name: 'tick', gain: 0.8 }],
    act(s, c) {
      const t = c.t;
      [['builder', [-5.6, -5.2], 0.0], ['jogger', [6.4, -4.2], 0.15], ['grandpa', [6.9, -4.6], 0.35], ['officer', [-8.5, -3.8], 0.2]].forEach(([n, from, t0]) => {
        const d = SQ[n]; hold(s, c, n, d.P, { ...d, g: 0 }); const ch = s[n], end = [ch.group.position.x, ch.group.position.z], path = [from, end], tot = life.pathLength(path), dist = life.travel(t, t0 - 0.6, 3.4, { accel: 0.4, stopAt: tot });
        if (dist < tot - 0.03) { life.walk(ch, path, dist, c.T, { gait: 'run' }); ch.expr({ eyes: 'wide', brows: 'worried', mouth: 'o' }); }
      });
      square(s, c, 0, { skip: ['builder', 'jogger', 'grandpa', 'officer'] }); sky(s, c, -9);
    } },
  // 3 ─ bakers glue their cakes to the plates
  { id: 'cakes', line: 'L03', pad: NP, cutAt: ['w:cakes'],
    shots: [{ pos: [BAK[0] - 1.4, 1.35, BAK[1] + 3.6], look: [BAK[0], 1.05, BAK[1] + 1.4], fov: 44 }, { pos: [BAK[0] + 0.5, 1.2, BAK[1] + 2.3], look: [BAK[0] + 0.1, 0.9, BAK[1] + 1.35], fov: 34 }],
    sfx: [{ at: 'w:glue', name: 'squish', gain: 0.6 }, { at: 'w:plates', name: 'plink', note: 2, gain: 0.4 }],
    act(s, c) {
      show(s.table, [BAK[0], 0, BAK[1] + 1.35]); const b = put(s, 'baker', BAK[0] + 0.15, BAK[1] + 0.6, 0); life.idle(b, c.T, { mood: 'happy' });
      b.pose({ armR: [70, -18, 0], armL: [55, -8, 0], head: [22, 0, 0] }).expr({ eyes: 'squint', brows: 'raised', mouth: 'teeth' });
      const h = handPos(s, b, 'R'); show(s.glue, [h.x, h.y - 0.02, h.z + 0.05], [PI * 0.85, 0, 0], 1.3);
      put(s, 'florist', BAK[0] - 3.2, BAK[1] + 2.6, 60).expr({ eyes: 'open', mouth: 'smile' }); life.idle(s.florist, c.T, {});
      extras(s, c, [['teen', SIDEN, 1.1, 0.3], ['dad', SIDES, 1.0, 0.6], ['kid_afro', [[6, -2.2], [18, -2.2]], 1.4, 0.1]]);
      const cu = put(s, 'artist', BAK[0] + 1.3, BAK[1] + 1.9, -30); life.idle(cu, c.T, {}); cu.pose({ head: [18, 0, 0] }).expr({ eyes: 'happy', mouth: 'smile' });
    } },
  // 4 ─ the mailboxes are on the roofs; the mailman just lets go
  { id: 'mail', line: 'L04', pad: NP, cutAt: ['w:the-0.05'], clock: [['w:the', '12:00']],
    shots: [{ pos: [PIK[0] + 4.6, 1.2, PIK[1] + 6.2], look: [PIK[0] + 1.6, 3.6, PIK[1]], fov: 52 }, { pos: [PIK[0] + 3.4, 0.9, PIK[1] + 3.4], look: [PIK[0] + 1.6, 2.6, PIK[1] + 0.2], fov: 56 }],
    sfx: [{ at: 'w:roofs', name: 'plink', note: 1, gain: 0.4 }, { at: 'w:go', name: 'whoosh', gain: 0.5 }, { at: 'w:go+0.9', name: 'ding', gain: 0.4 }],
    act(s, c) {
      const tg = W(c, 'w:go-0.15'), u = c.t - tg, p = put(s, 'postie', PIK[0] + 1.75, PIK[1] + 1.4, 20); life.idle(p, c.T, {});
      const op = smooth(seg(c.t, tg - 0.2, tg + 0.15)); p.pose({ armR: [lerp(60, 150, op), 10, 0], head: [-24, 0, 0] }).expr({ eyes: u > 0 ? 'happy' : 'open', mouth: 'smile' });
      extras(s, c, [['jogger', [[-24, -2.6], [4, -2.6]], 2.6, 0.2], ['fishmonger', SIDES, 1.0, 0.4], ['kid_backpack', [[-20, -3.6], [-2, -3.6]], 1.2, 0.7]]);
      const h = handPos(s, p, 'R');
      s.letters.forEach((o, i) => { const k = sat((u - 0.06 * i) / 0.8), P0 = [h.x + 0.04 * i, h.y + 0.05, h.z], P1 = [s.roofBox.position.x, s.roofBox.position.y + 0.3, s.roofBox.position.z + 0.3];
        if (k >= 1) return; show(o, mix3(P0, P1, easeIn(k)), [k * 6 + i, i * 0.6, k * 3]); });
    } },
  // 5 ─ dogs wear seatbelts
  { id: 'dogs', line: 'L05', pad: NP, cutAt: [],
    shots: [{ pos: [7.3, 1.05, -1.2], look: [8.5, 0.72, -3.35], fov: 40 }],
    sfx: [{ at: 0.1, name: 'click', gain: 0.6 }, { at: 'w:seatbelts', name: 'squeak', gain: 0.5 }],
    act(s, c) {
      const d = dogAt(s, c, [8.5, 0.49, -3.35], 0, { sit: 1, excited: 1 }); s.belt.visible = s.buckle.visible = true;
      show(s.belt, [8.5, 0.8, -3.12], [0, 0, 0.6]); show(s.buckle, [8.52, 0.76, -3.1], [0, 0, 0.6]);
      const gp = put(s, 'grandpa', 9.7, -2.8, -100); life.idle(gp, c.T, {}); gp.pose({ armR: [40, 10, 0] }).expr({ eyes: 'happy', mouth: 'smile' });
      extras(s, c, [['florist', [[2, -1.6], [16, -1.6]], 1.0, 0.5], ['boss', SIDEN, 1.2, 0.2]]);
    } },
  // 6 ─ the fountain gets a lid
  { id: 'lid', line: 'L06', pad: NP, lid: true, cutAt: [],
    shots: [{ pos: [2.4, 2.4, -5.8], look: [0, 0.8, -10], fov: 50 }],
    sfx: [{ at: 'w:lid', name: 'thud', gain: 0.7 }],
    act(s, c) { const k = smooth(seg(c.t, 0, W(c, 'w:lid'))); s.lid.position.y = lerp(2.6, 0.62, easeIn(k)); const b = put(s, 'builder', 2.6, -8.6, -120); b.pose({ armL: [100, 0, 0], armR: [100, 0, 0] }).expr({ eyes: 'squint', mouth: 'teeth' });
      extras(s, c, [['officer', [[-6, -4.6], [6, -4.6]], 1.0, 0.3], ['dad', [[-5.5, -16], [5.5, -16]], 1.1, 0.7], ['teen', [[6.2, -6], [6.2, -17]], 1.0, 0.1]]); } },
  // 7 ─ Mr Pickle still looks up every day; his car is up there, somewhere
  { id: 'pickle', line: 'L07', pad: NP, clock: '12:00', cutAt: ['w:his-0.05', 'w:somewhere-0.05'],
    shots: [{ on: 'pickle', dist: 1.5, yaw: 10, pitch: -12, fov: 44 }, { pos: [-6.4, 14, -10.8], look: [-8.4, 22.6, -15.6], fov: 40 }, { pos: [-2.6, 1.0, -9.2], look: [-6.2, 9, -14], fov: 56 }],
    sfx: [{ at: 'w:his', name: 'wah', gain: 0.35 }, { at: 'w:somewhere', name: 'shimmer', gain: 0.4 }],
    act(s, c) {
      const p = put(s, 'pickle', -2.8, -6.4, 150); life.idle(p, c.T, { mood: 'calm' }); p.pose({ head: [34, 0, 0], torso: [-6, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'flat' });
      carUp(s, c); square(s, c, 1, { skip: ['pickle', 'dad', 'kid_afro'] }); sky(s, c, 6);
    } },
  // 8 ─ Me? I'm always late (school, dinner, every clock in the house)
  { id: 'late', line: 'L08', pad: NP, clock: '', cutAt: ['w:late-0.05', 'w:every-0.05'], home: true,
    shots: [{ pos: [-17.5, 1.1, 1.6], look: [-6, 1.0, 0.6], fov: 46 }, { pos: H(2.6, 1.3, 3.4), look: H(0.4, 1.2, 0.4), fov: 48 }, { pos: H(1.15, 1.85, 1.3), look: H(1.15, 1.85, 0.08), fov: 40 }],
    sfx: [{ at: 0, name: 'step', gain: 0.5 }, { at: 0.2, name: 'step', gain: 0.5 }, { at: 0.4, name: 'step', gain: 0.5 }, { at: 'w:every', name: 'alarm', gain: 0.5 }],
    act(s, c) {
      const t = c.t, t2 = W(c, 'w:late-0.05');
      if (t < t2 + 0.05) { const path = [[-12, 0.6], [2, 0.6]], ch = s.kid; ch.group.visible = true; life.walk(ch, path, life.travel(t, -0.3, 4.2), c.T, { gait: 'run' }); ch.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true }); put(s, 'jogger', -9, 2.4, 90); life.idle(s.jogger, c.T, {});
        const bus = s.lib.Bus; if (bus) { bus.visible = true; life.drive(s.lib, 'Bus', [[-4, -1.4], [40, -1.4]], life.travel(t, 0, 5.5, { accel: 1.2 }), c.T); }
        extras(s, c, [['teen', [[-20, 3.4], [0, 3.4]], 1.1, 0.2], ['florist', [[-18, -3.4], [2, -3.4]], 1.0, 0.6], ['dad', [[-2, 3.4], [-20, 3.4]], 1.2, 0.1]]); }
      else { const k = putH(s, 'kid', 0.3, 1.2, 160); life.idle(k, c.T, { mood: 'nervous' }); life.lookAt(k, H(1.15, 1.85, 0.08), 1); k.expr({ eyes: 'shock', brows: 'worried', mouth: 'o' }); yard(s, c, { mum: { f: 30, pose: { armL: [60, -40, 0], armR: [60, -40, 0] } } }); }
    }, hall: 0 },
  // 9 ─ so Mum has one rule
  { id: 'rule', line: 'L09', pad: NP, home: true, hall: 0,
    shots: [{ on: 'mum', dist: 1.35, yaw: -14, pitch: -4, fov: 42 }],
    sfx: [{ at: 'w:rule', name: 'knock', gain: 0.6 }],
    act(s, c) { yard(s, c, { mum: { pose: { armL: [60, -40, 0], armR: [60, -40, 0] } } }); const k = putH(s, 'kid', KID[0], KID[1], 200); life.idle(k, c.T, { mood: 'nervous' }); } },
  // 10 ─ Mum: "Inside by eleven fifty-nine, Max!  Not twelve.  Eleven fifty-nine!"
  { id: 'mum', line: 'L10', pad: [0.03, 0.1], home: true, hall: 0, cutAt: [2.55, 3.7],
    shots: [{ on: 'mum', dist: 1.2, yaw: 12, pitch: -6, fov: 40 }, { on: 'kid', dist: 0.95, yaw: 30, pitch: 2, fov: 40 }, PORCHCU],
    sfx: [{ at: 'w:max', name: 'knock', gain: 0.5 }],
    act(s, c) {
      yard(s, c, { mum: { ex: { mouth: 'grin', eyes: 'angry' }, pose: { armR: [88, 6, 0], armL: [20, 10, 0] } } });
      const k = putH(s, 'kid', KID[0], KID[1], 195); life.idle(k, c.T, { mood: 'nervous' }); k.pose({ head: [-14, 0, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'teeth' });
    } },
  // 11 ─ I have never been outside at noon
  { id: 'never', line: 'L11', pad: NP, home: true, clock: '12:00', cutAt: ['w:not-0.05'],
    shots: [WINCU, { pos: H(-0.6, 1.4, 8.6), look: H(-2.0, 3.8, 0), fov: 42 }],
    sfx: [{ at: 0.1, name: 'creak', gain: 0.3 }],
    act(s, c) { maxWindow(s, c, { ex: { eyes: 'sad', brows: 'sad', mouth: 'flat' }, pose: { armL: [85, -20, 0], armR: [85, -20, 0], head: [-8, 0, 12] } }); fallUp(s, c, s.thing.hat0, H(-2.5, 0, 6.5), c.t - 0.4, 3, 1.3); fallUp(s, c, s.thing.Ball, H(1.5, 0.1, 6.0), c.t - 1.0, 5); } },
  // 12 ─ my little sister Poppy has one wish
  { id: 'poppy', line: 'L12', pad: NP, home: true, clock: '', cutAt: ['w:has-0.05'],
    shots: [{ pos: H(-1.2, 1.0, 7.4), look: H(-0.4, 1.3, 4.0), fov: 44 }, { pos: H(0.9, 0.45, 5.6), look: H(-0.4, 4.5, -2), fov: 56 }],
    sfx: [{ at: 'w:wish', name: 'shimmer', gain: 0.5 }],
    act(s, c) { const p = putH(s, 'girl', -0.4, 4.0, 160); life.idle(p, c.T, { mood: 'happy' }); p.pose({ head: [34, 0, 0], armL: [0, 40, 0], armR: [0, 40, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' }); show(s.clouds[0], H(1.5, 14, -10)); } },
  // 13 ─ Poppy: "I wanna touch a cloud!"
  { id: 'wish', line: 'L13', pad: [0.03, 0.08], home: true,
    shots: [{ on: 'girl', dist: 1.0, yaw: 6, pitch: 8, fov: 40 }],
    sfx: [{ at: 0.1, name: 'boing', gain: 0.4 }],
    act(s, c) { const p = putH(s, 'girl', -0.4, 4.0, 170); life.react(p, c.t, 0.05, 'jump', { amount: 1.2 }); p.pose({ armL: [0, 165, 0], armR: [0, 165, 0], head: [16, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' }); } },
  // 14 ─ she tried a ladder, a trampoline, mailing herself
  { id: 'tries', line: 'L14', pad: NP, home: true, cutAt: [0.82, 1.88],
    shots: [{ pos: H(5.4, 2.4, 6.2), look: H(3.0, 3.3, 3.2), fov: 50 }, { pos: H(-1.2, 1.1, 8.4), look: H(-3.4, 1.4, 4.4), fov: 48 }, { pos: H(-0.4, 1.1, 8.0), look: H(1.3, 0.7, 6.6), fov: 44 }],
    sfx: [{ at: 0.2, name: 'creak', gain: 0.4 }, { at: 'w:trampoline', name: 'boing', gain: 0.6 }, { at: 'w:trampoline+0.5', name: 'boing', gain: 0.5 }, { at: 'w:mail', name: 'thud', gain: 0.4 }],
    act(s, c) {
      const t = c.t, t2 = 0.82, t3 = 1.88;
      if (t < t2) { show(s.ladder, H(3.0, 0, 3.2)); const p = putH(s, 'girl', 3.0, 3.4, 180, 3.4); p.pose({ armL: [175, 0, 0], armR: [165, 10, 0], legL: 20, legR: -10, head: [30, 0, 0] }).expr({ eyes: 'squint', brows: 'worried', mouth: 'teeth' }); }
      else if (t < t3) { show(s.tramp, H(-3.4, 0, 4.4)); const u = t - t2, j = Math.abs(sin(u * 4.2)); const p = putH(s, 'girl', -3.4, 4.4, 160, 0.55 + 1.3 * j); p.pose({ armL: [0, 160, 0], armR: [0, 160, 0], legL: 10 * j, legR: -10 * j, head: [20, 0, 0] }).expr({ eyes: 'happy', mouth: 'open' }); }
      else { show(s.box, H(0.9, 0, 6.5)); const p = putH(s, 'girl', 0.9, 6.45, 10, -0.6); p.pose({ armL: [0, 120, 0], armR: [0, 120, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
        const po = putH(s, 'postie', 2.2, 7.2, -120); life.idle(po, c.T, {}); po.pose({ armR: [132, -8, 30], head: [10, 0, 10] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' }); }
    } },
  // 15 ─ Mum says there's only one way up there, and it's a one-way trip
  { id: 'oneway', line: 'L15', pad: NP, home: true, cutAt: ['w:and-0.05'],
    shots: [{ on: 'mum', dist: 1.3, yaw: 18, pitch: -4, fov: 42 }, { pos: [-3, 1.2, -6], look: [-6, 20, -14], fov: 52 }],
    sfx: [{ at: 'w:trip', name: 'wah', gain: 0.3 }],
    act(s, c) {
      if (c.t < W(c, 'w:and-0.05')) { yard(s, c, { mum: { ex: { eyes: 'half', brows: 'worried', mouth: 'flat' } } }); life.react(s.mum, c.t, 0.4, 'shake'); }
      else { carUp(s, c); sky(s, c, 4.5); square(s, c, 1); }
    } },
  // 16 ─ Grandma ties on her rope belt every morning.  A really, really long rope belt.
  { id: 'belt', line: 'L16', pad: NP, home: true, cutAt: [1.4, 3.37],
    shots: [{ pos: H(2.4, 1.3, 3.6), look: H(1.6, 1.0, 1.2), fov: 44 }, { pos: H(1.9, 1.0, 2.4), look: H(1.6, 0.85, 1.2), fov: 38 }, { pos: H(4.6, 2.6, 7.4), look: H(1.4, 0.4, 2.4), fov: 50 }],
    sfx: [{ at: 'w:ties', name: 'squeak', gain: 0.35 }, { at: 'w:long', name: 'slide', gain: 0.4 }],
    act(s, c) {
      yard(s, c, { gran: { x: 1.6, z: 1.2, f: 10, ex: { eyes: 'happy', mouth: 'smile' }, pose: { armL: [40, -30, 0], armR: [40, -30, 0], head: [-10, 0, 0] } } });
      show(s.coil, H(1.25, FY, 0.75)); belt(s, s.grandma, H(1.25, 0.15, 0.75));
      if (c.t > 3.32) { s.coil.scale.setScalar(1.8); for (let i = 0; i < 5; i++) rope(s, H(1.25 + 0.5 * i, 0.03, 0.75 + 0.9 * i), H(1.75 + 0.5 * i, 0.03, 1.65 + 0.9 * i)); }
    } },
  // 17 ─ her kite is tied to our fence: the only kite in town that never flew away
  { id: 'kite', line: 'L17', pad: NP, home: true, cutAt: ['w:the-0.05'],
    shots: [{ pos: H(4.6, 1.0, 10.6), look: H(3.6, 2.2, 8.6), fov: 46 }, { pos: H(2.2, 0.8, 11.0), look: H(3.6, 3.0, 8.9), fov: 52 }],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.25 }],
    act(s, c) { yard(s, c, { kite: true }); } },
  // 18 ─ [12:00 exactly] I looked out the window.  And Grandma was outside.
  { id: 'outside', line: 'L18', pad: NP, home: true, clock: '12:00', cutAt: ['w:i-0.05', 'w:and-0.05'],
    shots: [TOWER, WINCU, { pos: H(-1.0, 4.6, 3.0), look: H(1.6, 0.6, 7.0), fov: 46 }],
    sfx: [{ at: 0, name: 'ding', gain: 0.7 }, { at: 'w:outside', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      maxWindow(s, c, { ex: { eyes: 'shock', brows: 'raised', mouth: 'o' }, look: H(1.6, 1.0, 7.0) });
      const g = putH(s, 'grandma', 1.6, 7.0, 180); life.idle(g, c.T, { mood: 'happy' }); g.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      fallUp(s, c, s.thing.hat0, H(-2.5, 0, 6.5), c.t - 0.2, 3, 1.3); fallUp(s, c, s.thing.Ball, H(3.5, 0.1, 5.0), c.t - 0.6, 5); fallUp(s, c, s.thing.TrafficCone, H(-1.5, 0, 11.5), c.t - 1.0, 7);
      if (c.id === 'outside') belt(s, g, H(1.15, 0.05, 0.55));
    } },
  // 19 ─ [REHOOK] not holding anything; smiling while the whole town fell up around her
  { id: 'rehook', line: 'L19', pad: NP, clock: '12:00', wide: true, cutAt: ['w:just-0.05', 'w:while-0.05'],
    shots: [{ on: 'grandma', dist: 1.4, yaw: 0, pitch: -14, fov: 46 }, { pos: [2.4, 0.5, -3.6], look: [0, 2.0, -7.2], fov: 54 }, SQUP],
    sfx: [{ at: 'w:anything', name: 'shimmer', gain: 0.5 }, { at: 'w:fell', name: 'whoosh', gain: 0.5 }],
    act(s, c) {
      const g = put(s, 'grandma', MID[0], MID[1], 0); life.idle(g, c.T, { mood: 'happy' }); g.pose({ armL: [0, 20, 0], armR: [0, 20, 0], head: [10, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      belt(s, g, [MID[0] + 0.3, 0.03, MID[1] + 9]); noon(s, c, 1, 1.5 + c.t);
    } },
  // 20 ─ she looked up at my window.  And she winked.
  { id: 'wink', line: 'L20', pad: NP, home: true, clock: '', cutAt: ['w:and-0.05'],
    shots: [{ on: 'grandma', dist: 1.05, yaw: 8, pitch: 10, fov: 40 }, WINCU],
    sfx: [{ at: 'w:winked', name: 'ding', gain: 0.5 }],
    act(s, c) {
      const g = putH(s, 'grandma', 1.6, 7.0, 180); life.lookAt(g, H(-2.2, 4.2, 0), 1); const wk = c.t > W(c, 'w:winked') && c.t < W(c, 'w:winked') + 0.6;
      g.pose({ head: [-26, 20, 14] }).expr({ eyes: wk ? 'happy' : 'open', brows: wk ? 'skeptic' : 'raised', mouth: wk ? 'grin' : 'smile' });
      maxWindow(s, c, { ex: { eyes: 'shock', brows: 'raised', mouth: 'o' }, look: H(1.6, 1.0, 7.0) });
    } },
  // 21 ─ the next day, 11:58: Poppy's bed was empty
  { id: 'empty', line: 'L21', pad: NP, home: true, clock: [[0, '11:58']], hall: 2, cutAt: ['w:poppys-0.05'],
    shots: [{ pos: H(1.15, 1.85, 1.0), look: H(1.15, 1.85, 0.08), fov: 40 }, { pos: H(0.9, 4.2, 3.2), look: H(0, 4.0, 0), fov: 40 }],
    sfx: [{ at: 0, name: 'tick', gain: 0.8 }, { at: 'w:empty', name: 'wah', gain: 0.3 }],
    act(s, c) { yard(s, c, {}); } },
  // 22 ─ the window was open; she was in the middle of the square, arms up, waiting for the sky
  { id: 'square', line: 'L22', pad: NP, clock: '11:59', wide: true, cutAt: ['w:she-0.05', 'w:arms-0.05'],
    shots: [WINCU, SQW, { on: 'girl', dist: 1.3, yaw: 15, pitch: 10, fov: 44 }],
    sfx: [{ at: 0, name: 'creak', gain: 0.4 }, { at: 'w:sky', name: 'shimmer', gain: 0.4 }],
    act(s, c) {
      if (c.t < W(c, 'w:she-0.05')) { maxWindow(s, c, { ex: { eyes: 'shock', brows: 'worried', mouth: 'scream' }, pose: { armL: [120, -10, 0], armR: [120, -10, 0] } }); return; }
      const p = put(s, 'girl', MID[0], MID[1], 180); life.idle(p, c.T, { mood: 'happy' }); p.pose({ armL: [0, 160, 0], armR: [0, 160, 0], head: [30, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      square(s, c, 0, { ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, each: ch => life.lookAt(ch, [MID[0], 1, MID[1]], 0.9) }); sky(s, c, -9);
    } },
  // 23 ─ one minute.  I'm always late.  Today I could not be late.
  { id: 'minute', line: 'L23', pad: NP, home: true, clock: '11:59', hall: 3, cutAt: ['w:today-0.05'],
    shots: [{ on: 'kid', dist: 0.95, yaw: 0, pitch: 0, fov: 40 }, { pos: H(2.4, 0.7, 5.2), look: H(0.4, 0.9, 1.4), fov: 52 }],
    sfx: [{ at: 0, name: 'tick', gain: 0.8 }, { at: 0.5, name: 'tick', gain: 0.8 }, { at: 1.0, name: 'tick', gain: 0.8 }, { at: 'w:today', name: 'whoosh', gain: 0.5 }],
    act(s, c) {
      if (c.t < W(c, 'w:today-0.05')) { const k = putH(s, 'kid', 0.1, 1.3, 0); life.idle(k, c.T, { mood: 'nervous' }); k.expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth' }); }
      else { const u = c.t - W(c, 'w:today-0.05'), ch = s.kid; ch.group.visible = true; life.walk(ch, [[FX + 0.1, 0.6], [FX + 1.0, 6.5]], life.travel(u, 0, 4.5), c.T, { gait: 'run', y: FY }); ch.expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth' }); }
    } },
  // 24 ─ Grandma at the door, untying her rope belt: one end stays on the porch, the other end she gives to me
  { id: 'handoff', line: 'L24', pad: NP, home: true, hall: 3, cutAt: [2.2, 3.5],
    shots: [PORCHCU, { pos: H(1.05, 0.95, 2.0), look: H(1.35, 0.7, 0.45), fov: 40 }, { pos: H(3.3, 1.25, 2.6), look: H(1.0, 1.0, 1.7), fov: 42 }],
    sfx: [{ at: 'w:untying', name: 'squeak', gain: 0.4 }, { at: 'w:gave', name: 'thud', gain: 0.4 }],
    act(s, c) {
      const g = putH(s, 'grandma', 0.7, 1.0, 25); life.idle(g, c.T, {}); g.pose({ armR: [72, -6, 0], head: [-10, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'smile' });
      const k = putH(s, 'kid', KID[0], KID[1], 200); life.idle(k, c.T, { mood: 'nervous' }); k.pose({ armL: [72, -6, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      const a = handPos(s, g, 'R'), b = handPos(s, k, 'L'); rope(s, POST.map((v, i) => i === 1 ? 0.9 : v), a.toArray()); rope(s, a.toArray(), b.toArray()); rope(s, [POST[0], 0.85, POST[2]], [POST[0], 0.95, POST[2]], 5.5);
    } },
  // 25 ─ Grandma: "Read the whole sign, Max.  Nobody reads the whole sign."
  { id: 'gran', line: 'L25', pad: [0.03, 0.1], home: true, hall: 3, cutAt: ['w:nobody-0.05'],
    shots: [{ on: 'grandma', dist: 1.15, yaw: -10, pitch: -2, fov: 40 }, { on: 'kid', dist: 0.95, yaw: 30, pitch: 4, fov: 40 }],
    act(s, c) {
      const g = putH(s, 'grandma', 0.7, 1.0, 25); life.idle(g, c.T, {}); g.pose({ armR: [30, 10, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smile' });
      const k = putH(s, 'kid', KID[0], KID[1], 200); life.idle(k, c.T, { mood: 'nervous' }); k.expr({ eyes: 'wide', brows: 'worried', mouth: 'flat' });
    } },
  // 26 ─ the sign on the town hall: AT NOON, EVERYTHING FALLS UP...
  { id: 'sign', line: 'L26', pad: NP, clock: '11:59', cutAt: ['w:at-0.05'], sharp: true,
    shots: [{ pos: [SIGN[0] - 2.0, 1.8, SIGN[1] + 5.0], look: [SIGN[0], 1.9, SIGN[1]], fov: 46 }, { pos: [SIGN[0] - 1.58, 2.0, SIGN[1] + 4.3], look: [SIGN[0], 2.0, SIGN[1]], fov: 44 }],
    sfx: [{ at: 'w:falls', name: 'boing', gain: 0.3 }],
    act(s, c) { square(s, c, 0, { skip: ['fishmonger', 'artist', 'pickle', 'kid_backpack'] }); const p = put(s, 'girl', MID[0], MID[1], 180); p.pose({ armL: [0, 160, 0], armR: [0, 160, 0] }); } },
  // 27 ─ ...except what you're holding.  (slow; the music stops)
  { id: 'twist', line: 'L27', pad: [0.15, 0.35], clock: '11:59', sharp: true, music: 'stop',
    shots: [{ pos: [SIGN[0] - 1.1, 1.52, SIGN[1] + 3.1], look: [SIGN[0], 1.5, SIGN[1]], fov: 30, dolly: [0.38, 0, -1.0] }],
    sfx: [{ at: 0, name: 'shimmer', gain: 0.5 }],
    act(s, c) { square(s, c, 0, { skip: ['fishmonger', 'artist', 'pickle', 'kid_backpack'] }); } },
  // 28 ─ not hold on.  Holding.  Whatever you're holding stays with you.
  { id: 'holding', line: 'L28', pad: NP, home: true, hall: 3, music: 'hero', cutAt: ['w:whatever-0.05'],
    shots: [{ on: 'kid', dist: 0.9, yaw: 10, pitch: 2, fov: 38 }, { pos: H(2.4, 1.0, 3.5), look: H(1.6, 0.75, 2.4), fov: 34 }],
    sfx: [{ at: 'w:holding', name: 'ding', gain: 0.6 }],
    act(s, c) { const k = putH(s, 'kid', KID[0], KID[1], 200); life.idle(k, c.T, {}); k.pose({ armL: [72, -6, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: c.t > W(c, 'w:whatever') ? 'grin' : 'o' }); const b = handPos(s, k, 'L'); rope(s, [POST[0], 0.9, POST[2]], b.toArray()); } },
  // 29 ─ so I ran.  Rope in one hand.  11:59 and 50 seconds.
  { id: 'ran', line: 'L29', pad: NP, clock: [[0, '11:59'], ['w:eleven', '11:59:50']], wide: true, cutAt: ['w:rope-0.05', 'w:eleven-0.05'],
    shots: [{ pos: [-16, 1.0, 2.6], look: [-4, 1.0, 0.2], fov: 48 }, { pos: [-1.2, 0.5, -1.6], look: [-0.2, 0.7, -5.4], fov: 52 }, SQW],
    sfx: [...[0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.1].map(at => ({ at, name: 'step', gain: 0.6 })), { at: 'w:eleven', name: 'tick', gain: 0.9 }],
    act(s, c) {
      const t = c.t, ch = s.kid; ch.group.visible = true; const path = [[-10, 0.8], [-1, 0.6], [0, -6.2]]; life.walk(ch, path, Math.min(life.pathLength(path) - 0.05, life.travel(t, -1.5, 5.4)), c.T, { gait: 'run' }); ch.pose({ armL: [60, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth' });
      const h = handPos(s, ch, 'L'); rope(s, h.toArray(), [h.x - 6, 0.03, h.z + 0.4]); rope(s, [h.x - 6, 0.03, h.z + 0.4], [-22, 0.03, 1]);
      const p = put(s, 'girl', MID[0], MID[1], 180); p.pose({ armL: [0, 160, 0], armR: [0, 160, 0], head: [30, 0, 0] }).expr({ eyes: 'happy', mouth: 'smile' });
      square(s, c, 0, { ex: { eyes: 'shock', brows: 'worried', mouth: 'o' } }); sky(s, c, -9);
    } },
  // 30 ─ the bell rang.  I grabbed Poppy's hand.  And we fell.  Up.
  { id: 'fell', line: 'L30', pad: NP, clock: [[0, '12:00']], wide: true, cutAt: ['w:i-0.05', 'w:and-0.05', 'w:up-0.08'],
    shots: [TOWER, { pos: [1.4, 1.1, -5.2], look: [0, 1.0, -7.2], fov: 44 }, { pos: [1.6, 0.9, -4.2], look: [0, 2.5, -7.2], fov: 52 }, SQUP],
    sfx: [{ at: 0, name: 'ding', gain: 0.9 }, { at: 0.35, name: 'ding', gain: 0.7 }, { at: 'w:grabbed', name: 'click', gain: 0.5 }, { at: 'w:fell', name: 'whoosh', gain: 0.6 }, { at: 'w:up', name: 'boing', gain: 0.6 }],
    act(s, c) {
      const t = c.t, tf = W(c, 'w:fell-0.1'), u = Math.max(0, t - tf), y = 0.75 + 0.5 * 4.5 * u * u + 0.6 * u;
      if (u <= 0) { const m = put(s, 'kid', MID[0] - 0.45, MID[1] + 0.1, 150); m.pose({ armR: [50, 30, 0], armL: [40, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'teeth' }); const p = put(s, 'girl', MID[0], MID[1], 210); p.pose({ armL: [0, 160, 0], armR: [50, 30, 0], head: [20, 0, 0] }).expr({ eyes: 'happy', mouth: 'smile' }); }
      else pair(s, c, [MID[0] - 0.2, y, MID[1]], 180, { rope: [POST[0] - FX - 20, 0.03, 4] });
      noon(s, c, sat(u * 2), u);
    } },
  // 31 ─ past the bakery, past the rooftops, past Mr Pickle's car!
  { id: 'past', line: 'L31', pad: NP, clock: '12:00', wide: true, cutAt: ['w:past+0.4', 'w:mister-0.4'],
    shots: [{ pos: [7.0, 4.2, -1.2], look: [9.5, 4.6, -4.4], fov: 52 }, { pos: [1.5, 12.0, 4.0], look: [0, 10.5, -4.0], fov: 52 }, { pos: [-5.6, 21.0, -10.5], look: [-8.4, 22.4, -15.6], fov: 46 }],
    sfx: [{ at: 0, name: 'whoosh', gain: 0.5 }, { at: 'w:rooftops', name: 'whoosh', gain: 0.5 }, { at: 'w:car', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const t = c.t, t2 = W(c, 'w:past+0.4'), t3 = W(c, 'w:mister-0.4');
      if (t < t2) pair(s, c, [9.3, 2.8 + 1.4 * t, -3.6], 210, { rope: [0, 0.03, -7] });
      else if (t < t3) pair(s, c, [0.4, 8.0 + 1.4 * (t - t2), -4.0], 180, { rope: [0, 0.03, -7] });
      else { pair(s, c, [-6.8, 20.4 + 0.8 * (t - t3), -13.6], 150, { rope: [0, 0.03, -7], ex: { eyes: 'shock', mouth: 'o' }, exG: { eyes: 'shock', mouth: 'o' } }); }
      carUp(s, c); for (const [i, k] of [[1, 'hat1'], [2, 'hat2'], [4, 'Ball']]) fallUp(s, c, s.thing[k], [i * 1.2 - 2, 6 + i, -5 - i], 1.5 + t, i);
    } },
  // 32 ─ the rope went tight, like a kite.  And Poppy reached out...
  { id: 'tight', line: 'L32', pad: NP, clock: '12:00', wide: true, cutAt: ['w:and-0.05'],
    shots: [{ pos: [4.8, 14.5, -2.4], look: [0.4, 17.5, -8.2], fov: 52 }, { pos: [1.6, 16.9, -9.4], look: [0.4, 17.9, -6.8], fov: 44 }],
    sfx: [{ at: 'w:tight', name: 'creak', gain: 0.6 }, { at: 'w:reached', name: 'shimmer', gain: 0.5 }],
    act(s, c) { pair(s, c, [0.4, 17.6, -6.8], 180, { rope: [0, 0.03, -7], reach: c.t > W(c, 'w:and') }); for (const [i, k] of [[1, 'hat1'], [2, 'hat2']]) fallUp(s, c, s.thing[k], [i * 1.5 - 2, 12 + i, -5 - i], 2 + c.t, i); } },
  // 33 ─ Poppy: "It's cold!  It's so cold!"
  { id: 'cold', line: 'L33', pad: [0.03, 0.1], clock: '12:00', wide: true, cutAt: ['w:its+0.02'],
    shots: [{ pos: [1.0, 17.2, -8.6], look: [0.1, 17.9, -6.8], fov: 40 }, { pos: [3.6, 16.6, -3.0], look: [0.4, 17.9, -7.0], fov: 46 }],
    sfx: [{ at: 0.1, name: 'shimmer', gain: 0.6 }],
    act(s, c) { pair(s, c, [0.4, 17.75, -6.8], 180, { rope: [0, 0.03, -7], reach: true, exG: { eyes: 'happy', brows: 'raised', mouth: 'open' }, ex: { eyes: 'happy', mouth: 'grin' } }); } },
  // 34 ─ 12:01, gravity flipped back; everything up there stayed up there.  But not us: Grandma pulled us in, hand over hand, like her kite.
  { id: 'reel', line: 'L34', pad: NP, clock: [[0, '12:01']], wide: true, music: 'tag', cutAt: ['w:everything-0.05', 'w:grandma-0.05'],
    shots: [{ pos: [3.4, 16.4, -2.2], look: [0.4, 17.0, -6.8], fov: 50 }, { pos: [-6.6, 20.4, -9.6], look: [-8.4, 22.6, -15.6], fov: 44 }, { pos: [2.2, 0.9, -0.6], look: [0, 2.4, -5.0], fov: 52 }],
    sfx: [{ at: 0, name: 'powerdown', gain: 0.5 }, { at: 'w:grandma', name: 'creak', gain: 0.5 }, { at: 'w:hand', name: 'creak', gain: 0.4 }],
    act(s, c) {
      const t = c.t, tg = W(c, 'w:grandma-0.05'), k = smooth(seg(t, tg, c.dur)), y = lerp(17.6, 2.6, k);
      pair(s, c, [0.4, y, -6.8 + 3 * k], 180, { rope: [0, 1.0, -3.6] }); carUp(s, c);
      const g = put(s, 'grandma', 0, -3.6, 180); const hd = sin(c.T * 6) > 0; g.pose({ armL: [hd ? 150 : 100, 0, 0], armR: [hd ? 100 : 150, 0, 0], head: [30, 0, 0] }).expr({ eyes: 'squint', brows: 'raised', mouth: 'teeth' });
      for (const [i, kk] of [[1, 'hat1'], [2, 'hat2'], [4, 'Ball']]) show(s.thing[kk], [i * 1.6 - 3, 19 + i, -9 - i], [0.4 * i, c.T * 0.2, 0.3], kk.startsWith('hat') ? 1.3 : 1);
    } },
  // 35 ─ that's when I got it: the kite on the fence, the rope belt, every clock in our house ten minutes fast
  { id: 'clues', line: 'L35', pad: NP, home: true, clock: '', hall: 0, cutAt: ['w:the-0.05', 'w:rope-0.05', 'w:every-0.05'],
    shots: [{ on: 'kid', dist: 1.0, yaw: 4, pitch: 0, fov: 40 }, { pos: H(4.6, 1.0, 10.6), look: H(3.6, 2.2, 8.6), fov: 46 }, { pos: H(1.9, 1.0, 2.4), look: H(1.6, 0.85, 1.2), fov: 38 }, { pos: H(1.15, 1.85, 1.0), look: H(1.15, 1.85, 0.08), fov: 40 }],
    sfx: [{ at: 'w:fence', name: 'plink', note: 1, gain: 0.5 }, { at: 'w:belt', name: 'plink', note: 3, gain: 0.5 }, { at: 'w:fast', name: 'plink', note: 5, gain: 0.5 }],
    act(s, c) {
      const k = putH(s, 'kid', 0.6, 3.0, 160); life.idle(k, c.T, {}); k.expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      yard(s, c, { kite: true, gran: { x: 1.6, z: 1.2, f: 10, pose: { armL: [40, -30, 0], armR: [40, -30, 0] } } }); show(s.coil, H(1.25, FY, 0.75)); belt(s, s.grandma, H(1.25, 0.15, 0.75));
    } },
  // 36 ─ I was never late.  They were keeping me inside, until I was big enough to hold on to someone.
  { id: 'inside', line: 'L36', pad: NP, home: true, hall: 0, cutAt: ['w:they-0.05'],
    shots: [{ pos: H(0.6, 1.3, 5.4), look: H(0.6, 1.0, 1.2), fov: 48 }, { pos: H(-0.2, 0.9, 4.6), look: H(0.9, 0.8, 2.4), fov: 40 }],
    sfx: [{ at: 'w:someone', name: 'shimmer', gain: 0.4 }],
    act(s, c) {
      yard(s, c, { mum: { f: 0, ex: { eyes: 'happy', brows: 'raised', mouth: 'smile' } }, gran: { x: -0.6, z: 1.1, f: 10 } });
      const k = putH(s, 'kid', -0.1, 2.4, 0); life.idle(k, c.T, { mood: 'happy' }); k.pose({ armR: [20, 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const p = putH(s, 'girl', 1.05, 2.4, 0); life.idle(p, c.T, { mood: 'happy' }); p.pose({ armL: [20, 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 37 ─ at noon, the whole town falls up.  For once, I was right on time.  (loops to the hook)
  { id: 'end', line: 'L37', pad: [0.04, 0.7], clock: [[0, '12:00']], wide: true, cutAt: ['w:for-0.05'],
    shots: [SQUP, { pos: [0.6, 1.1, -3.6], look: [0, 1.6, -7.2], fov: 48 }],
    cards: [{ text: 'Follow for more!', at: 'w:time', style: 'pop', y: 40 }],
    sfx: [{ at: 0, name: 'ding', gain: 0.6 }, { at: 'w:time', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      noon(s, c, 1, c.t + 0.5, { sq: { skip: ['jogger', 'builder', 'boss'] } });
      const g = put(s, 'grandma', -0.7, -7.0, 0); g.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' }); belt(s, g, [-0.7, 0.03, 2]);
      const m = put(s, 'kid', 0, -7.0, 0); m.pose({ armL: [20, 30, 0], armR: [20, 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const p = put(s, 'girl', 0.65, -7.0, 0); p.pose({ armL: [20, 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' });
      for (const ch of [g, m, p]) life.idle(ch, c.T, { mood: 'happy' });
    } },
];
const BEAT = Object.fromEntries(beats.map(b => [b.id, b]));
{ let last = '11:55'; for (const b of beats) { b._clock0 = last; if (b.clock) last = Array.isArray(b.clock) ? b.clock.at(-1)[1] : b.clock; } }
