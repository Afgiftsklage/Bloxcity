// three — "When Mom counts to THREE"  (Sister Stories #27, a ~17 s gag; script w6-gag-counts-to-three, STORY.md)
// One gag: the living room is more scared of Mom's counting than the kids are. One prop group tidies itself per number:
// ONE = the kids and three pillows, TWO = six crayons and their box, TWO AND A HALF = the floor lamp, THREE = 2.5 s of nothing.
// "I've never gotten this far." Bean tests it with one foot, everything collapses, and the last frame IS frame 1.
// No music and no other moving thing in the room. The WIDE is one locked camera, so the props' movement (or its absence) is all you see.
// Stage space: the living room is turned so its door wall is at the back: x right, y up, z toward the viewer. Facing 0 = toward the camera.
// Depth stack for 9:16: crayons on the rug (z 0.35) < pillows + kids on the couch (z -0.8) < Mom behind the couch (z -1.7) < open door.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, lerp3, sat, rad } from '../../web/src/engine/util.js';

// Delivered 22 Dec 2026 on the engine as it was that morning: a re-render keeps that picture and movement (frame 0 and the last frame match exactly, and the 2.5 s of silence after "THREE" is the joke).
export const look = 1, acting = false;
export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};
export const set = {
  model: 'lib/set_livingroom.glb', bounds: { x: [-2.1, 2.5], y: [0.08, 2.6], z: [-2.4, 3.2] },
  noCast: /^(Wall_|Ceiling|Skirting|LivingWin_|LivingDoor_Stub|Curtain|CeilingLamp|UnderSofa|LampShade|TVScreen)/,
};

const { sin, cos, PI, abs, max, min } = Math;
// ---- marks
const SOFA_Z = -0.9, SOFA_SY = 0.78, SEAT = 0.41;
const BX = -0.52, DX = 0.52, KZ = -0.88, BF = 14, DF = -14;            // kids: x, z, facing (a little toward each other)
const MOM = [0, -1.72], MOM_Y = 0.17;                                   // Mom behind the couch, cheated up (her feet are never seen)
const P = { w: 0.29, h: 0.29, t: 0.13 };                                // pillow size
const SEATS = [-0.27, 0, 0.27], SEAT_Z = -0.66;                         // where the pillows line up
const FL = [[-0.62, -0.2, 24], [0.08, -0.26, -12], [0.5, -0.2, -28]]; // where they lie on the floor: x, z, yaw (middle one = the pillow Bean kicks off)
const BOX = [-0.27, 0.16], BW = 0.37, BD = 0.27, BH = 0.062;            // crayon box
const CR = 0.026, CL = 0.215;                                           // crayon radius, length
const CRAYONS = ['#E63946', '#F58A1F', '#FFD23F', '#3FAE5A', '#2F7FE0', '#8A4FD0'];
const SCAT = [[0.05, 0.16, 35], [0.15, 0.32, -30], [0.27, 0.13, 64], [0.35, 0.30, 14], [0.47, 0.12, -46], [0.55, 0.32, 78]];   // scattered on the rug: x, z, yaw
const LAMP = [0.56, -1.98];
const slotX = i => BOX[0] - BW / 2 + 0.03 + CR + i * ((BW - 0.06 - 2 * CR) / 5);

let Q0, X = {};                                                         // THREE helpers + everything built in setup()

// ---------------------------------------------------------------- build
function pillowGeo(T) {                                                 // a stuffed square: pinched corners, fat middle
  const n = 26, pos = [], idx = [];
  for (const f of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, v = j / n * 2 - 1, pin = 1 - 0.09 * (1 - Math.pow(u, 2)) * Math.pow(abs(v), 6), pin2 = 1 - 0.09 * (1 - Math.pow(v, 2)) * Math.pow(abs(u), 6);
    const th = Math.pow(max(0, 1 - Math.pow(abs(u), 3.2)), 0.55) * Math.pow(max(0, 1 - Math.pow(abs(v), 3.2)), 0.55);
    pos.push(u * P.w / 2 * pin2, v * P.h / 2 * pin, f * P.t / 2 * th);
  }
  const m = (n + 1) * (n + 1);
  for (const o of [0, m]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; o ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function makePillow(s, geo, parent) {
  const T = s.THREE, g = s.prim('group', [], parent ? { parent } : {});
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#ff6f4e', roughness: 0.85 })); m.name = 'Pillow'; m.castShadow = m.receiveShadow = true; g.add(m);
  for (const x of [-1, 1]) for (const y of [-1, 1]) s.prim('sphere', [0.014], { parent: g, color: '#ffe2b0', rough: 0.9, pos: [x * P.w * 0.49, y * P.h * 0.49, 0] });     // corner tassels
  s.prim('sphere', [0.017], { parent: g, color: '#ffe2b0', rough: 0.8, pos: [0, 0, P.t * 0.49] }); s.prim('sphere', [0.017], { parent: g, color: '#ffe2b0', rough: 0.8, pos: [0, 0, -P.t * 0.49] });
  return g;
}

export function setup(s) {
  const T = s.THREE, move = (n, fn) => { const o = s.obj(n); if (!o) return null; fn(o); s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible }); return o; };
  Q0 = { q: new T.Quaternion(), e: new T.Euler(), v: new T.Vector3(), a: new T.Quaternion(), b: new T.Quaternion() };
  // the room, turned so the door wall is behind the couch
  s.room.rotation.y = -PI / 2; s.room.position.set(0.2, 0, 0); s.rest.set(s.room, { p: s.room.position.clone(), q: s.room.quaternion.clone(), s: s.room.scale.clone(), v: true });
  for (const o of s.props.values()) if (/^(Wall_Right|TV|GameConsole|CoffeeTable|TableLeg|Remote|Bowl|ThrowPillow|Lamp|CatBasket|CatCushion|YarnBall|GrandmaChair|CeilingLamp|Shelf|Book)/.test(o.name)) move(o.name, x => { x.visible = false; });
  // door centred behind the couch: slide it along its wall and close the wall up around it
  move('LivingDoor_Root', o => { o.position.z = 0.2; });
  move('Wall_Left_1', o => { o.position.z = 0.2; });
  const w0 = s.obj('Wall_Left_0'), w2 = w0.clone(); w0.parent.add(w2); w2.name = 'Wall_Left_9';
  const span = (o, a, b) => { const bb = new T.Box3().setFromObject(o), len = max(bb.max.x - bb.min.x, 0.01), sc = (b - a) / len; o.scale.z *= sc; o.position.z = (a + b) / 2; };
  s.room.updateMatrixWorld(true); w2.updateMatrixWorld(true); span(w2, 0.72, 2.4); s.rest.set(w2, { p: w2.position.clone(), q: w2.quaternion.clone(), s: w2.scale.clone(), v: true });
  move('Wall_Left_0', o => span(o, -2.4, -0.32)); move('Wall_Left_2', o => { o.visible = false; });
  move('Skirting_Left0', o => { const c = o.clone(); o.parent.add(c); c.updateMatrixWorld(true); span(c, 0.72, 2.4); s.rest.set(c, { p: c.position.clone(), q: c.quaternion.clone(), s: c.scale.clone(), v: true }); span(o, -2.4, -0.32); });
  move('Sofa', o => { o.position.set(SOFA_Z, 0, 0.2); o.scale.y *= SOFA_SY; });
  for (const [n, c, ei] of [['LivingDoor_stub', '#c99a62', 0.12], ['doorstubfloor', '#8a5f3a', 0]]) if (s.mats[n]) { s.mats[n].color.set(c); s.mats[n].emissive?.set('#ffb765'); s.mats[n].emissiveIntensity = ei; }      // a warm hall, not a white-out: Mom's face must win
  Object.assign(s.mats.living_rug, { map: null, normalMap: null }); s.mats.living_rug.color.set('#d8c2a0'); s.mats.living_rug.roughness = 1; s.mats.living_rug.roughnessMap = null; s.mats.living_rug.needsUpdate = true;      // plain rug: the crayons are the only pattern
  move('UnderSofa', o => { o.visible = false; });
  move('Rug', o => { o.position.x = 0.35; o.position.z = 0.2; });
  [[0.92, 1.5], [1.32, 1.62]].forEach(([z, y], i) => { for (const [n, d] of [['Photo', 0], ['PhotoPic', 0.02]]) move(n + i, o => { o.position.set(-2.47 + d, y, z); o.rotation.y += PI / 2; }); });
  move('Photo2', o => { o.visible = false; }); move('PhotoPic2', o => { o.visible = false; });

  // three pillows (world copies) + one in each kid's outer hand
  const geo = pillowGeo(T); X.pil = [0, 1, 2].map(() => makePillow(s, geo));
  X.hold = {}; for (const [n, h] of [['bean', 'R'], ['dottie', 'L']]) { const g = makePillow(s, geo); g.position.set(0, -0.15 - P.h * 0.5, 0); g.scale.setScalar(1 / characters[n].scale); s[n].hold('pillow', g, true, h);
    s.rest.set(g, { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: true }); X.hold[n] = g; }

  // crayon box: tray + hinged lid (hinge along the back edge)
  const blue = '#2456c9', b = X.box = s.prim('group'), pr = (d, p, c = blue, o = {}) => s.prim('box', d, { parent: b, pos: p, color: c, rough: 0.5, ...o });
  pr([BW, 0.01, BD], [0, 0.005, 0]); pr([BW, BH, 0.012], [0, BH / 2, BD / 2]); pr([BW, BH, 0.012], [0, BH / 2, -BD / 2]); pr([0.012, BH, BD], [-BW / 2, BH / 2, 0]); pr([0.012, BH, BD], [BW / 2, BH / 2, 0]);
  pr([BW - 0.03, 0.004, BD - 0.03], [0, 0.012, 0], '#f4e7c8');
  s.label(s.prim('group', [], { parent: b, pos: [0, BH / 2, BD / 2 + 0.0075] }), 'CRAYONS', { w: BW * 0.92, h: BH * 0.8, color: '#ffe14d', font: '900 130px "DejaVu Sans", sans-serif' });
  X.lid = s.prim('group', [], { parent: b, pos: [0, BH + 0.004, -BD / 2] });
  s.prim('box', [BW + 0.012, 0.014, BD + 0.012], { parent: X.lid, pos: [0, 0.007, BD / 2], color: '#ffd23f', rough: 0.5 });
  const lab = s.prim('group', [], { parent: X.lid, pos: [0, 0.0155, BD / 2], rot: [-PI / 2, 0, 0] });
  s.label(lab, 'CRAYONS', { w: BW * 0.94, h: BD * 0.5, color: '#2456c9', font: '900 170px "DejaVu Sans", sans-serif' });
  // six crayons, lying along z; the inner group rolls
  X.cray = CRAYONS.map(c => { const g = s.prim('group'), r = s.prim('group', [], { parent: g });
    s.prim('cyl', [CR, CR, CL * 0.8], { parent: r, color: c, rough: 0.55, rot: [PI / 2, 0, 0], pos: [0, 0, -CL * 0.1] });
    s.prim('cyl', [CR * 0.3, CR * 0.82, CL * 0.18], { parent: r, color: c, rough: 0.4, rot: [PI / 2, 0, 0], pos: [0, 0, CL * 0.39] });
    for (const z of [-0.42, 0.24]) s.prim('cyl', [CR * 1.03, CR * 1.03, CL * 0.05], { parent: r, color: '#2a1d1a', rough: 0.6, rot: [PI / 2, 0, 0], pos: [0, 0, CL * z] });
    s.prim('box', [CR * 0.9, 0.003, CL * 0.36], { parent: r, color: '#fff6e0', rough: 0.7, pos: [0, CR * 1.0, -CL * 0.09] });      // the label: makes the roll visible
    return { g, r }; });

  // bendy floor lamp: 9 pole segments + a shade
  const L = X.lamp = s.prim('group', [], { pos: [LAMP[0], 0, LAMP[1]] }); s.prim('cyl', [0.13, 0.15, 0.035], { parent: L, pos: [0, 0.018, 0], color: '#c98a3c', rough: 0.35, metal: 0.4 });
  X.seg = []; let par = L, y = 0.035; const SL = 0.185;
  for (let i = 0; i < 9; i++) { const j = s.prim('group', [], { parent: par, pos: [0, i ? SL : y, 0] }); s.prim('cyl', [0.017, 0.017, SL], { parent: j, pos: [0, SL / 2, 0], color: '#c98a3c', rough: 0.35, metal: 0.4 }); s.prim('sphere', [0.0175], { parent: j, color: '#c98a3c', rough: 0.35, metal: 0.4 }); X.seg.push(j); par = j; }
  X.neck = s.prim('group', [], { parent: par, pos: [0, SL, 0] });
  X.shade = s.prim('cyl', [0.12, 0.215, 0.25], { parent: X.neck, pos: [0, 0.05, 0], color: '#ffe3ae', emissive: '#ffb64d', ei: 0, rough: 0.9, cast: false });
  s.prim('sphere', [0.02], { parent: X.neck, pos: [0, 0.19, 0], color: '#c98a3c', rough: 0.35, metal: 0.4 });
  X.bulb = s.addLight('point', { color: '#ffc274', distance: 4.5, parent: X.neck, pos: [0, -0.1, 0.1] });
  // room light: warm hall behind Mom, a soft fill from the camera so faces read
  X.hall = s.addLight('point', { color: '#ffd9a0', distance: 4, pos: [0, 1.75, -2.75] });
  X.fill = s.addLight('point', { color: '#fff0da', distance: 0, pos: [-0.9, 2.1, 2.4] });
  X.back = s.addLight('point', { color: '#ffdcae', distance: 3.2, pos: [-1.3, 2.2, -1.4] });

  s.key.position.set(0.9, 2.5, 2.6); s.key.target.position.set(0, 0.6, -1.0); s.key.target.updateMatrixWorld(); s.rim.castShadow = false;

  // where the held pillows are when the kids stop dead (they fly on from there)
  const inHands = () => { s.scene.updateMatrixWorld(true); return ['bean', 'dottie'].map(n => ({ p: X.hold[n].getWorldPosition(new T.Vector3()).toArray(), q: X.hold[n].getWorldQuaternion(new T.Quaternion()) })); };
  fightPose(s, 1); X.from = inHands();
  kids(s); s.bean.pose(DOWN); s.dottie.pose(mirror(DOWN)); X.grab = inHands();      // and where they are when the kids snatch them back
}

// ---------------------------------------------------------------- props as pure functions of time
const quat = (x, y, z) => new Q0.q.constructor().setFromEuler(Q0.e.set(rad(x), rad(y), rad(z), 'YXZ'));
const FLAT = i => quat(-90, FL[i][2], 0), onFloor = i => [FL[i][0], P.t / 2 + 0.018, FL[i][1]], onSeat = i => [SEATS[i], SEAT + P.h / 2, SEAT_Z];
function pil(i, p, q, sq = 1) { const o = X.pil[i]; o.visible = true; o.position.set(...p); o.quaternion.copy(q); const w = 1 + (1 - sq) * 0.6; o.scale.set(w, sq, w); return o; }
const mixq = (a, b, k) => a.clone().slerp(b, sat(k));
const arc = (a, b, k, h) => { const p = lerp3(a, b, k); p[1] += h * 4 * k * (1 - k); return p; };
const settle = (t, amp, f = 5, d = 7) => t < 0 ? 0 : amp * Math.exp(-t * d) * cos(t * f * 2 * PI);
const pilSeat = (i, roll = 0, lean = 0) => { const o = pil(i, onSeat(i), quat(-6 - lean, 0, 0)); if (roll) { o.position.x += -sin(rad(roll)) * P.h / 2; o.quaternion.copy(quat(-6 - lean, 0, roll)); } return o; };

// box: lid 0 = open .. 1 = shut
function box(lid, { tip = 0, lean = 0, hop = 0 } = {}) {
  X.box.position.set(BOX[0], 0.02 + hop, BOX[1]); X.box.rotation.set(0, rad(-6), 0); X.lid.rotation.set(rad(-138 * (1 - lid)), 0, 0);
  if (tip) { const a = rad(-tip); X.box.rotation.z = a; X.box.position.x += BW / 2 * (1 - cos(a)); X.box.position.y += BW / 2 * sin(-a); }                // about its right edge
  if (lean) { const a = rad(-lean); X.box.rotation.x = a; X.box.position.y += BD / 2 * sin(-a); }                                                    // front edge up = leaning toward Mom
}
const inBox = i => { const dx = slotX(i) - BOX[0]; return [BOX[0] + dx, 0.02 + 0.016 + CR, BOX[1] - dx * sin(rad(-6)) * 1]; };
function crayon(i, p, yaw, roll = 0) { const c = X.cray[i]; c.g.visible = true; c.g.position.set(...p); c.g.rotation.set(0, rad(yaw), 0); c.r.rotation.set(0, 0, roll); }
const onRug = i => [SCAT[i][0], 0.02 + CR, SCAT[i][1]];
const crayHome = () => CRAYONS.forEach((_, i) => { X.cray[i].g.visible = false; });       // lid shut: nothing to see (and nothing to poke through)

// lamp: bend = total degrees over the pole (+ = toward the right, away from Mom; - = toward her), nod = extra shade tilt, on = 0..1
function lamp(bend, nod, on) {
  X.seg.forEach((j, i) => { j.rotation.z = -rad(bend) * (0.4 + 1.2 * i / 8) / 9; }); X.neck.rotation.z = -rad(nod);
  X.shade.material.emissiveIntensity = 0.04 + 0.6 * on; X.bulb.intensity = 2.3 * on; X.fill.intensity = 6 + 4 * on;
}
const SAD = [36, 50];                                                      // frame 1: bent away from Mom, head hanging

// ---------------------------------------------------------------- kids
function kids(s, b = {}, d = {}) {
  s.bean.at(BX + (b.x || 0), KZ + (b.z || 0), BF + (b.turn || 0), SEAT); s.dottie.at(DX + (d.x || 0), KZ + (d.z || 0), DF + (d.turn || 0), SEAT);
  s.bean.pose({ auto: { idle: 0, blink: false } }); s.dottie.pose({ auto: { idle: 0, blink: false } });
}
const RAISE = { armR: [14, 160, 0], elbowR: 10, armL: [48, 38, 0], elbowL: 62, torso: [4, -8, -5], head: [2, 12, 4], legL: 12, legR: -10, kneeL: 14, kneeR: 10 };
const mirror = p => ({ armL: p.armR, elbowL: p.elbowR, armR: p.armL, elbowR: p.elbowL, torso: [p.torso[0], -p.torso[1], -p.torso[2]], head: [p.head[0], -p.head[1], -p.head[2]], legL: p.legR, legR: p.legL, kneeL: p.kneeR, kneeR: p.kneeL });
const mixPose = (a, b, k) => { const o = {}; for (const n of Object.keys(a)) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, b[n][i], k)) : lerp(a[n], b[n], k); return o; };
const DOWN = { armR: [58, 6, 0], elbowR: 6, armL: [30, 30, 0], elbowL: 40, torso: [30, 10, 6], head: [-14, 14, 0], legL: 34, legR: 26, kneeL: 62, kneeR: 58 };
const SWING = { armR: [104, -20, 0], elbowR: 4, armL: [-20, 46, 0], elbowL: 40, torso: [14, 34, 4], head: [2, -8, 0], legL: 26, legR: -20, kneeL: 24, kneeR: 8 };
const DUCK = { armR: [30, 96, 0], elbowR: 30, armL: [70, 40, 0], elbowL: 95, torso: [-6, -10, -14], head: [8, 6, -8], legL: 22, legR: 8, kneeL: 42, kneeR: 34 };
const YELL_B = { eyes: 'wide', brows: 'angry', mouth: 'scream', look: [1, 0] }, YELL_D = { eyes: 'open', brows: 'angry', mouth: 'grin', look: [-1, 0] };
// frame 1 = fightPose(s, 1). Both ends of the video are built from it.
function fightPose(s, k = 1) {
  kids(s); s.bean.pose(RAISE).expr(YELL_B); s.dottie.pose(mirror(RAISE)).expr(YELL_D);
  X.hold.bean.visible = X.hold.dottie.visible = k > 0;
}
// stopped dead: the same pose, only the eyes slide back toward Mom; roll = leaning in toward her
function frozen(s, { roll = 0, look = 1, tr = 0, calm = false } = {}) {
  kids(s); s.bean.pose(RAISE); s.dottie.pose(mirror(RAISE)); X.hold.bean.visible = X.hold.dottie.visible = false;
  s.bean.group.rotation.z = -rad(roll) + tr; s.dottie.group.rotation.z = rad(roll) - tr;
  s.bean.expr({ eyes: 'wide', brows: 'worried', mouth: calm ? 'flat' : 'teeth', look: [look, -0.3], sweat: true }); s.dottie.expr({ eyes: 'wide', brows: 'worried', mouth: calm ? 'flat' : 'teeth', look: [-look, -0.3], sweat: true });
}

// ---------------------------------------------------------------- Mom
const M_ONE = { armR: [66, -4, 0], elbowR: 40, armL: [8, 16, 0], elbowL: 18, torso: [6, 0, 0], head: [-2, 0, 0] };       // one arm out, below her head
const M_REST = { armR: [-8, 34, 0], elbowR: 78, armL: [-8, 34, 0], elbowL: 78, torso: [0, 0, 0], head: [-2, 0, 0] };     // hands on her hips-ish
function mom(s, p, e = {}) { s.mom.at(MOM[0], MOM[1], 0, MOM_Y).pose(p).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.2], ...e }); return s.mom; }

// ---------------------------------------------------------------- lights + defaults
export function base(s, c) {
  s.key.intensity = 24; s.practical.intensity = 0; s.setLights(0); s.hemi.intensity = 0.9;
  s.rim.intensity = 0.9; X.hall.intensity = 1.6; X.back.intensity = 1.5;
  const d = s.obj('LivingDoor_Pivot'); if (d) d.rotation.y = -rad(100);
}

// ---------------------------------------------------------------- cameras
const FAR = 3.3;
const WIDE = { pos: [0, 1.82, 2.42], look: [0, 0.70, -0.95], fov: 54, still: true, focus: [0, 1.0, -0.95] };
const momCam = (dist, fov, y = 0) => ({ pos: [0.02, 1.40 + y, MOM[1] + 0.2 + dist], look: [0, 1.22 + y, MOM[1]], fov, focus: 'mom', dolly: [0, 0, -0.05] });

// a barely audible room tone up to THREE and again from Mom's confession: the 2.5 s hold is the only true silence, so it lands as a stop
const room = f => ({ name: 'file', file: `audio_src/room_${f}.wav`, at: 0, peak: 0.03 });
const plink = (at, note) => ({ name: 'plink', at, note, gain: 0.8 });
export const beats = [
  { id: 'one', line: 'L01', pad: [0.1, 0.1], min: 1.6, cuts: 1, shots: [WIDE],
    sfx: [room('a'), { name: 'thud', at: 0.86, gain: 0.5, pan: -0.3 }, { name: 'thud', at: 0.96, gain: 0.42, pan: 0.3 }],
    act(s, c) {
      const t = c.t, go = 0.36;
      mom(s, M_ONE, t < 0.12 ? { mouth: 'o' } : t > 0.9 ? { eyes: 'half' } : {}); s.mom.pose({ auto: { idle: 0, blink: false } });
      if (t < 0.22) fightPose(s); else { frozen(s, { look: smooth(seg(t, 0.55, 0.85)) }); if (t < 0.55) { s.bean.expr({ mouth: 'scream' }); s.dottie.expr({ mouth: 'grin' }); } }
      // the kids stop, the pillows don't: they fly on and flop on the floor
      if (t < go) { X.hold.bean.visible = X.hold.dottie.visible = true; X.pil[0].visible = X.pil[2].visible = false; }
      else for (const [i, k, land] of [[0, 0, 0.86], [2, 1, 0.96]]) { const u = seg(t, go, land), f = X.from[k], q = mixq(f.q, FLAT(i), smooth(u * 1.1)); const a = f.p, b = onFloor(i), p = lerp3(a, b, u); p[1] = lerp(a[1], b[1], u * u); pil(i, p, q, 1 + (t > land ? settle(t - land, -0.12, 4, 9) : 0)); }
      pil(1, onFloor(1), FLAT(1)); box(0); CRAYONS.forEach((_, i) => crayon(i, onRug(i), SCAT[i][2], i)); lamp(SAD[0], SAD[1], 0);
    } },
  { id: 'pillows', dur: 1.75, cuts: 1, shots: [{ pos: [0, 0.8, 1.5], look: [0, 0.42, -0.7], fov: 56, dolly: [0, -0.02, -0.1], focus: [0, 0.45, -0.6] }],
    sfx: [plink(0.12, 0), ...[0, 1, 2].flatMap(i => [0, 1, 2, 3].map(k => ({ name: 'step', at: 0.34 + i * 0.1 + k * 0.115, gain: 0.3, pan: (i - 1) * 0.4 }))), ...[0, 1, 2].map(i => ({ name: 'squish', at: 1.17 + i * 0.13, gain: 0.55, pan: (i - 1) * 0.4 }))],
    act(s, c) {
      const t = c.t; mom(s, M_REST); frozen(s, { look: 1 });
      const watch = smooth(seg(t, 0.5, 0.9)); s.bean.expr({ look: [lerp(1, 0.4, watch), lerp(-0.3, 0.9, watch)] }); s.dottie.expr({ look: [lerp(-1, -0.4, watch), lerp(-0.3, 0.9, watch)] });      // only their eyes follow
      [0, 1, 2].forEach(i => {
        const d = i * 0.1, up = backOut(seg(t, 0.1 + d, 0.32 + d)), wk = seg(t, 0.34 + d, 0.82 + d), h0 = 0.86 + i * 0.13, hop = seg(t, h0, h0 + 0.3), land = t - h0 - 0.3;
        const a = onFloor(i), foot = [SEATS[i], P.h / 2 + 0.018, -0.36], w = smooth(wk), stand = [lerp(a[0], foot[0], w), lerp(a[1], foot[1], sat(up)), lerp(a[2], foot[2], w)];
        const waddle = wk > 0 && wk < 1 ? sin(wk * 4 * PI) * 13 : 0; stand[1] += abs(waddle) / 13 * 0.02;
        const pre = smooth(seg(t, h0 - 0.1, h0)) * (hop > 0 ? 0 : 1);
        if (hop <= 0) { pil(i, [stand[0], stand[1] - pre * 0.035, stand[2]], quat(lerp(-90, 0, up), lerp(FL[i][2], 0, w), waddle), 1 - 0.24 * pre); return; }
        const p = arc(foot, onSeat(i), easeInOut(hop) * 0.4 + hop * 0.6, 0.16), sq = land > 0 ? 1 + settle(land, -0.2, 4.2, 9) : 1 + 0.14 * sin(hop * PI);
        p[1] += (sq - 1) * P.h / 2; pil(i, p, quat(-6 * hop, 0, land > 0 ? settle(land, 5 * (i - 1 || 0.6), 3, 8) : 0), sq);
      });
      box(0); X.box.visible = false; crayHome();      // the camera stands where the crayons lie
      lamp(SAD[0], SAD[1], 0);
    } },
  { id: 'two', line: 'L02', pad: [0.06, 0.08], cuts: 1, shots: [momCam(2.25, 38)], act(s, c) { rest(s, 0); frozen(s); mom(s, count(c, 58)); } },
  { id: 'crayons', dur: 2.0, cuts: 1, shots: [{ pos: [0.07, 0.98, 1.9], look: [0.07, 0.40, 0.0], fov: 57, dolly: [0, -0.03, -0.08], focus: [0, 0.05, 0.2] }],
    sfx: [plink(0.08, 2), ...[0, 1, 2, 3, 4, 5].map(i => ({ name: 'knock', at: cIn(i), gain: 0.2 + 0.02 * i, pan: -0.2 })), { name: 'rattle', at: 0.3, gain: 0.22 }, { name: 'rattle', at: 0.85, gain: 0.2 }, { name: 'slip', at: 1.12, gain: 0.35, pan: 0.3 }, { name: 'click', at: 1.72, gain: 0.8, pan: -0.2 }],
    act(s, c) {
      const t = c.t; rest(s, 0); frozen(s); mom(s, M_REST);
      const ex = lerp(0.5, -0.7, smooth(seg(t, 0.2, 1.1))) + (t > 1.1 && t < 1.5 ? 0.7 * sin(seg(t, 1.1, 1.5) * PI) : 0);      // only their eyes follow the line, then the late one
      s.bean.expr({ look: [ex * 0.8 + 0.3, 0.9] }); s.dottie.expr({ look: [ex * 0.8 - 0.4, 0.9] });
      const shut = easeIn(seg(t, 1.52, 1.72)), bump = t > 1.72 ? settle(t - 1.72, 0.012, 5, 14) : 0; box(shut, { hop: max(0, bump) });
      CRAYONS.forEach((_, i) => {
        const T1 = cIn(i), T0 = i === 5 ? 1.06 : 0.12 + i * 0.05, a = onRug(i), b = inBox(i), rim = BOX[0] + BW / 2 + 0.05, tHop = T1 - 0.13;
        const line = [rim + 0.02, 0.02 + CR, BOX[1]];
        const al = smooth(seg(t, T0, T0 + (i === 5 ? 0.14 : 0.22))), yaw = lerp(SCAT[i][2], 0, al);
        if (t < tHop) { const k = i === 5 ? easeIn(seg(t, T0 + 0.04, tHop)) * 0.6 + seg(t, T0 + 0.04, tHop) * 0.4 : smooth(seg(t, T0 + 0.05, tHop)); const x = lerp(a[0], line[0], k), z = lerp(a[2], line[2], smooth(seg(k, 0, 0.7)));
          crayon(i, [x, a[1] + (i === 5 && t > T0 ? abs(sin(k * PI * 3)) * 0.02 : 0) + (t > T0 && t < T0 + 0.12 ? sin(seg(t, T0, T0 + 0.12) * PI) * 0.03 : 0), z], yaw, i - (x - a[0]) / CR); }
        else { const u = seg(t, tHop, T1), p = arc(line, b, u, 0.075); p[1] += t > T1 ? max(0, settle(t - T1, 0.008, 6, 16)) : 0; crayon(i, p, lerp(0, -6, u), i - (p[0] - a[0]) / CR); }
      });
      if (t > 1.8) crayHome();
    } },
  { id: 'half', line: 'L03', pad: [0.06, 0.12], cuts: 1, shots: [momCam(1.8, 37, 0.03)], act(s, c) { rest(s, 1); frozen(s); mom(s, count(c, 70), { eyes: 'squint' }); } },
  { id: 'lamp', dur: 1.8, cuts: 1, shots: [WIDE],
    sfx: [plink(0.14, 4), { name: 'creak', at: 0.22, gain: 0.5, pan: 0.5 }, { name: 'boing', at: 0.42, gain: 0.4, pan: 0.5 }, { name: 'click', at: 0.98, gain: 0.8, pan: 0.5 }],
    act(s, c) {
      const t = c.t; rest(s, 1); mom(s, M_REST);
      const up = easeIn(seg(t, 0.2, 0.44)), w = t > 0.44 ? settle(t - 0.44, -17, 3.4, 5.5) * sin(min(1, (t - 0.44) * 8) * PI / 2) : 0;
      lamp(SAD[0] * (1 - up) + w, SAD[1] * (1 - easeIn(seg(t, 0.26, 0.5))) + w * 0.6, t > 0.98 ? (t < 1.03 ? 0.4 : t < 1.07 ? 0.15 : 1) : 0);
      frozen(s); const lk = smooth(seg(t, 0.25, 0.45)) * (1 - smooth(seg(t, 1.25, 1.5)));      // both glance at the lamp, then back
      s.bean.expr({ look: [1, lerp(-0.3, -0.9, lk)] }); s.dottie.expr({ look: [lerp(-1, 0.7, lk), lerp(-0.3, -0.9, lk)] });
    } },
  { id: 'three', line: 'L04', pad: [0.12, 0.15], cuts: 1, shots: [momCam(1.55, 36, 0.0)], act(s, c) { rest(s, 1, 1); frozen(s); mom(s, count(c, 78), { eyes: 'squint' }); s.mom.pose({ auto: { blink: false } }); } },
  { id: 'hold', dur: 2.5, cuts: 1, shots: [WIDE],
    act(s, c) {                                                          // everything leans toward Mom and waits. Nothing happens.
      const k = 1, tr = sin(c.t * 2 * PI * 8.5) * 0.35;
      mom(s, M_REST, { look: [c.t > 1.35 ? (c.t < 1.95 ? -0.6 : 0.6) : 0, 0.1] }); s.mom.pose({ auto: { idle: 0.25 } });
      frozen(s, { roll: 10, tr: rad(sin(c.t * 2 * PI * 7) * 0.12) }); pilSeat(0, -9, 0); pilSeat(1, 0, 9); pilSeat(2, 9, 0); box(1, { lean: 9 }); crayHome(); lamp(-15 * k + tr, -10 + tr * 2, 1);
    } },
  { id: 'far', line: 'L05', pad: [0.02, 0.1], cuts: 1, shots: [{ ...momCam(1.6, 37, 0.04), dolly: [0, 0, 0.05] }], sfx: [room('b')],
    act(s, c) {
      rest(s, 1, 1); frozen(s); const t = c.t, dn = smooth(seg(t, 0.05, 0.55));
      mom(s, mixPose(M_REST, { ...M_REST, torso: [2, 0, 3], head: [-6, -10, 5] }, dn), { eyes: t < 0.55 ? 'half' : 'open', brows: 'worried', mouth: 'whisper', look: t < 0.6 ? [0, 0.3] : t < 1.45 ? [0.75, 0.25] : t < 2.0 ? [-0.6, 0.35] : [0, 0] });
    } },
  { id: 'test', dur: 1.35, cuts: 1, shots: [{ pos: [0, 1.55, 2.0], look: [0, 0.60, -0.9], fov: 52, dolly: [0, 0, -0.08], focus: [-0.3, 0.9, -0.85] }],
    sfx: [{ name: 'slide', at: 0.42, gain: 0.25, pan: -0.3 }, { name: 'thud', at: 0.86, gain: 0.55, pan: -0.1 }],
    act(s, c) {
      const t = c.t; mom(s, M_REST, { brows: 'worried', eyes: 'open', look: [-0.3, 0.9] }); crayHome(); box(1); lamp(0, 0, 1);
      frozen(s, { roll: 3, calm: true });
      const leg = smooth(seg(t, 0.12, 0.42)) * (1 - 0.55 * smooth(seg(t, 0.8, 1.1)));
      s.bean.at(BX, KZ, BF + 26 * smooth(seg(t, 0, 0.25)), SEAT).pose({ legL: lerp(12, 62, leg), kneeL: lerp(24, 4, leg), legR: -4, kneeR: 8, torso: [-7 * leg, -4, -6], armR: [10, lerp(160, 110, leg), 0] });
      s.bean.expr({ eyes: t > 0.95 ? 'open' : 'wide', brows: t > 0.95 ? 'raised' : 'worried', mouth: t > 1.0 ? 'smirk' : 'flat', look: t < 0.12 ? [1, -0.3] : t < 0.95 ? [0.5, 0.9] : [1, -0.4], sweat: t < 0.95 });
      s.dottie.expr({ look: t < 0.3 ? [-1, -0.3] : t < 0.95 ? [-0.7, 0.9] : [-1, -0.4], mouth: t > 1.0 ? 'grin' : 'teeth', eyes: t > 1.0 ? 'open' : 'wide', brows: t > 1.0 ? 'raised' : 'worried', sweat: t < 1.0 });
      pushed(t); pilSeat(1); pilSeat(2);
    } },
  { id: 'again', dur: 1.7, cuts: 1, shots: [WIDE],
    cards: [{ text: 'Follow for more!', style: 'pop', at: -1.3, dur: 1.1, y: 81, size: 96 }],
    sfx: [{ name: 'click', at: 0.06, gain: 0.5, pan: 0.5 }, { name: 'boing', at: 0.1, gain: 0.45, pan: 0.5 }, { name: 'rattle', at: 0.3, gain: 0.7, pan: -0.2 }, { name: 'rattle', at: 0.5, gain: 0.45, pan: 0.1 }, { name: 'squish', at: 0.26, gain: 0.5 }, { name: 'whoosh', at: 0.86, gain: 0.4, pan: -0.2 }, { name: 'squish', at: 1.04, gain: 0.7, pan: 0.2 }],
    act(s, c) {
      const t = c.t, E = c.dur, F = E - 0.35;                             // F: from here on it is exactly frame 1
      // lamp flops away again, light out
      const f = easeIn(seg(t, 0.05, 0.4)), w = t > 0.4 ? settle(t - 0.4, 12, 3, 6) * (1 - seg(t, 1.1, F)) * sin(min(1, (t - 0.4) * 8) * PI / 2) : 0; lamp(SAD[0] * f + w, SAD[1] * f + w, t < 0.09 ? 1 : 0);
      // box tips, lid flies open, crayons roll out to where they were in frame 1
      const tip = t < 0.32 ? easeOut(seg(t, 0.08, 0.32)) : 1 - easeIn(seg(t, 0.45, 0.68)); box(1 - easeOut(seg(t, 0.1, 0.3)), { tip: 42 * tip, hop: t > 0.68 ? max(0, settle(t - 0.68, 0.012, 5, 12)) * (1 - seg(t, 1, F)) : 0 });
      X.box.updateMatrixWorld(true); CRAYONS.forEach((_, i) => { const T0 = 0.24 + (5 - i) * 0.035, u = seg(t, T0, T0 + 0.62), a = X.box.localToWorld(new Q0.v.constructor(slotX(i) - BOX[0], 0.016 + CR, 0)).toArray(), b = onRug(i), k = easeOut(u); if (t < 0.12) { X.cray[i].g.visible = false; return; }
        const p = lerp3(a, b, k); p[1] = lerp(a[1], b[1], sat(u * 3)) + (u > 0 && u < 0.35 ? sin(u / 0.35 * PI) * 0.12 : 0); crayon(i, p, lerp(-6, SCAT[i][2], k), i + (b[0] - p[0]) / CR); });
      // kids: duck for a pillow, up, Bean lands one, both back on their marks
      const G = 0.5, dn = smooth(seg(t, 0.06, 0.34)), upp = smooth(seg(t, G, 0.76)), sw = smooth(seg(t, 0.78, 0.98)), bk = smooth(seg(t, 1.08, F)); kids(s, { x: 0.3 * sw * (1 - bk) }, { x: 0.07 * sw * (1 - bk) });
      const pb = t < G ? mixPose(RAISE, DOWN, dn) : t < 0.75 ? mixPose(DOWN, RAISE, upp) : t < 1.05 ? mixPose(RAISE, SWING, sw) : mixPose(SWING, RAISE, bk);
      const pd = t < G ? mixPose(RAISE, DOWN, dn) : t < 0.8 ? mixPose(DOWN, RAISE, upp) : t < 1.05 ? mixPose(RAISE, DUCK, smooth(seg(t, 0.9, 1.04))) : mixPose(DUCK, RAISE, bk);
      s.bean.pose(pb).expr(t < 0.4 ? { eyes: 'wide', brows: 'raised', mouth: 'grin', look: [0.4, 0.8] } : YELL_B); s.dottie.pose(mirror(pd)).expr(t < 0.4 ? { eyes: 'wide', brows: 'angry', mouth: 'grin', look: [-0.4, 0.8] } : t > 0.98 && t < 1.2 ? { eyes: 'wince', mouth: 'scream', brows: 'angry' } : YELL_D);
      X.hold.bean.visible = X.hold.dottie.visible = t >= G;
      pil(0, [0, -1, 0], FLAT(0)).visible = false; pil(1, onFloor(1), FLAT(1));
      // the other two pillows drop flat on the seat and get grabbed   (X.pil[0] = the middle one, X.pil[2] = the right one)
      if (t < G) { const k = easeIn(seg(t, 0.04, 0.22)), h = seg(t, 0.24, G - 0.02); [[0, 1, -0.16], [2, 2, 0.3]].forEach(([m, i, x], n) => { const a = onSeat(i), g = X.grab[n], flat = [lerp(a[0], x, k), lerp(a[1], SEAT + P.t / 2, k), a[2]], q = quat(lerp(-6, -88, k), 0, 0);
        const p = arc(flat, g.p, smooth(h), 0.1); p[2] += 0.16 * sin(h * PI); pil(m, p, mixq(q, g.q, smooth(h))); }); } else X.pil[2].visible = false;
      // Mom takes a breath: the arm comes up, the mouth opens
      const up = smooth(seg(t, 1.05, F)); mom(s, mixPose(M_REST, M_ONE, up), t < 0.5 ? { brows: 'raised', eyes: 'wide', mouth: 'flat' } : t < 1.05 ? { eyes: 'half', brows: 'neutral', mouth: 'flat' } : { mouth: t > 1.3 ? 'o' : 'flat' }); s.mom.pose({ auto: { idle: 0, blink: false } });
    } },
];
function cIn(i) { return i === 5 ? 1.48 : 0.5 + i * 0.13; }
// Mom's counting arm: a small beat down on the word
function count(c, up) { const k = smooth(seg(c.t, 0, 0.1)), b = sin(sat((c.t - 0.05) / 0.28) * PI); return { ...M_ONE, armR: [up - 10 * b, -14, 0], elbowR: 48 + 8 * b, torso: [5 + 2 * b, 0, 0], head: [-3 - 3 * b * k, 0, 0] }; }
// the room between the numbers: n = 0 pillows done, 1 crayons done too, l = lamp done
function rest(s, n, l = 0) { [0, 1, 2].forEach(i => pilSeat(i)); if (n) { box(1); crayHome(); } else { box(0); CRAYONS.forEach((_, i) => crayon(i, onRug(i), SCAT[i][2], i)); } l ? lamp(0, 0, 1) : lamp(SAD[0], SAD[1], 0); }
// Bean's foot pushes the left pillow off: it slides, tips over the edge and lands flat on the middle floor mark
function pushed(t) {
  const sl = smooth(seg(t, 0.36, 0.56)), fall = seg(t, 0.52, 0.86), a = onSeat(0), e = [a[0] + 0.05, a[1], a[2] + 0.13], b = onFloor(1);
  if (fall <= 0) { pil(0, lerp3(a, e, sl), quat(-6 + 14 * sl, 0, 0)); return; }
  const p = lerp3(e, b, fall); p[1] = lerp(e[1], b[1], fall * fall); pil(0, p, mixq(quat(8, 0, 0), quat(90, FL[1][2], 0), smooth(fall)), 1 + (t > 0.86 ? settle(t - 0.86, -0.12, 4, 9) : 0));
}
export { WIDE };
