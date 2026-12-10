// dec11 — "When your sister eats your LAST SLICE"  (Sister Stories #16, non-holiday; toy family, the cozy room at night, ~48 s)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Council 2026-12-10 (research/council/2026-12-10-relatable-premise.md): the most relatable premise.
// The last slice in the box is Bean's: Mom put a pepperoni SMILEY on it and wrote "FOR BEAN" in the lid. Bean shouts from the hall;
// the viewer watches Dottie eat it in seconds 1-4 (two bites, never one: no copyable choking stunt). Bean runs in to an empty box.
// Dottie blames the sleeping cat (Muffin opens one offended eye), Mom: "Muffin is ASLEEP", so she flips it to Bean with fake tears.
// Mom punishes Bean; Dottie gloats behind her back. Mom's trap baits Dottie's pride: "only a pizza EXPERT would know what was on it."
// "Easy! A pepperoni SMILEY face! I'm the BEST!" ...oops. BUSTED. Mom: crusts only for Dottie, and a fresh smiley slice for Bean.
// Ending B (send line) with "Follow for more!" on screen; Dottie's hand creeps toward Bean's new slice -> loops to frame 1.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};
export const props = [{ name: 'cat', file: 'lib/char_cat.glb' }];

// ---- blocking marks
const TBL = [0.0, -1.34], TH = 0.42;                          // the coffee table, moved back between the kids; its top height
const BOX = [0.0, -1.26];                                     // the pizza box on the table
const CAT = [1.08, -1.32], CATF = -22, CATS = 1.2;            // Muffin asleep on the rug, right of the table
const DL = [-0.42, -0.84], BR = [0.42, -0.8];                 // Dottie left, Bean right (the box between them, behind)
const DB = [-0.2, -0.96];                                     // Dottie at the box (hook)
const BIN = [-1.25, 0.35];                                    // Bean runs in from the hall
const MDOOR = [-1.05, -0.05];                                 // Mom just inside, lights on
const MP = [0.95, -0.36];                                     // Mom on Bean's side (keeps her out of the kids' shots)
const MG = [0.0, -0.32];                                     // Mom in front of the kids (hands out the slices)
const DC = [0.02, -1.02];                                      // Dottie creeping up behind Bean (loop)
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;
const FDB = 16;                                               // Dottie at the box, turned toward the camera
const FMD = faceTo(MDOOR, [0, -0.9]), FMP = faceTo(MP, BR), FMPD = faceTo(MP, DL), FMG = 180;
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const SAUCE = 0.34;                                           // the dab of sauce Dottie misses when she wipes her mouth (the viewer's clue)

// ---- shared camera setups
const twoCam = { pos: [0.0, 0.95, 0.55], look: [0.0, 0.6, -1.1], fov: 54, focus: [0, 0.55, -1.0] };
const hookCam = { pos: [-0.06, 0.9, 0.04], look: [-0.34, 0.74, -1.05], fov: 56, focus: 'dottie' };          // Dottie + the open box with "FOR BEAN"
const boxCam = { pos: [0.08, 0.8, -0.62], look: [0.0, 0.46, -1.28], fov: 44, focus: [0, 0.46, -1.26] };     // close on the empty box
const catCam = { pos: [0.95, 0.55, -0.55], look: [0.98, 0.2, -1.18], fov: 48, focus: [1.0, 0.2, -1.2] };
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.15, yaw: -30, pitch: 4, fov: 46 };
const threeCam = { pos: [0.95, 1.3, 1.45], look: [-0.35, 0.8, -0.65], fov: 60, focus: 'dottie' };
const backCam = { pos: [-0.95, 0.95, 0.45], look: [-0.15, 0.72, -0.85], fov: 64, focus: 'dottie' };      // Dottie in front, Mom busy with Bean behind
const dotCU = { ...dotCam, dist: 0.72, yaw: -12, pitch: 2 };

// ---- props built in code (setup runs once)
const CHEESE = '#f7c548', DOUGH = '#e4a75a', CRUST = '#c77d33', PEP = '#b3301c', CARD = '#c99a5c';
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// a slice "standing up": its top faces +z, the tip points -y, the crust is at the group origin. inner group .eat scales from the tip (bites)
function slice(s, { smiley = true, L = 0.16 } = {}) {
  const g = s.prim('group', []); s.scene.remove(g);
  const eat = g.eat = s.prim('group', [], { parent: g });
  const stand = s.prim('group', [], { parent: eat, rot: [0, 0, PI / 2] });          // build flat (top +y, tip -x), then stand it up: Rx then Rz
  const flat = s.prim('group', [], { parent: stand, rot: [PI / 2, 0, 0] });
  const Cyl = s.prim('cyl', [0.01, 0.01, 0.01], { parent: flat, visible: false }).geometry.constructor;
  const wedge = (r, h, y, col, rough) => { const m = s.prim('cyl', [r, r, h], { color: col, rough, parent: flat, pos: [-L, y, 0] }); m.geometry.dispose(); m.geometry = new Cyl(r, r, h, 18, 1, false, PI / 2 - PI / 6, PI / 3); return m; };
  wedge(L, 0.014, 0.0, DOUGH, 0.8);
  wedge(L * 0.97, 0.008, 0.01, CHEESE, 0.55);
  s.prim('cyl', [0.016, 0.016, L * 1.0], { color: CRUST, rough: 0.8, parent: flat, pos: [-0.012, 0.006, 0], rot: [PI / 2, 0, 0] });
  if (smiley) {
    const pep = (x, z, r) => s.prim('cyl', [r, r, 0.005], { color: PEP, rough: 0.5, parent: flat, pos: [x, 0.016, z] });
    pep(-0.088, 0.018, 0.011); pep(-0.088, -0.018, 0.011);                                          // eyes (toward the tip: the slice is held tip-up)
    for (let k = 0; k < 6; k++) { const t = -1.1 + k * 0.44; pep(-0.056 + 0.024 * cos(t), 0.036 * sin(t), 0.008); }   // the smile (curving down toward the crust)
  }
  return g;
}
function crust(s) {
  const g = s.prim('group', []); s.scene.remove(g);
  s.prim('cyl', [0.016, 0.016, 0.16], { color: CRUST, rough: 0.8, parent: g, rot: [0, 0, 0] });
  return g;
}
export function setup(s) {
  // ---- the coffee table moves back between the kids (room.glb parts; positions re-set every frame in base)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));
  // ---- the pizza box: cardboard tray + lid hinged at the back, "FOR BEAN" written inside the lid
  const box = s.box = s.prim('group', [], { pos: [BOX[0], TH, BOX[1]] });
  s.prim('box', [0.38, 0.012, 0.38], { color: CARD, rough: 0.9, parent: box, pos: [0, 0.006, 0] });
  for (const [x, z, w, d] of [[0, 0.185, 0.38, 0.01], [0, -0.185, 0.38, 0.01], [0.185, 0, 0.01, 0.38], [-0.185, 0, 0.01, 0.38]]) s.prim('box', [w, 0.045, d], { color: CARD, rough: 0.9, parent: box, pos: [x, 0.0225, z] });
  s.prim('box', [0.36, 0.002, 0.36], { color: '#f1e3c8', rough: 0.95, parent: box, pos: [0, 0.013, 0] });          // paper liner
  const hinge = s.lid = s.prim('group', [], { parent: box, pos: [0, 0.045, -0.19], rot: [rad(-102), 0, 0] });
  s.prim('box', [0.38, 0.01, 0.38], { color: CARD, rough: 0.9, parent: hinge, pos: [0, 0, 0.19] });
  s.prim('box', [0.37, 0.002, 0.37], { color: '#ead7b4', rough: 0.95, parent: hinge, pos: [0, -0.006, 0.19] });
  const note = s.label(hinge, ['FOR', 'BEAN ♥'], { w: 0.3, h: 0.24, color: '#d22b22', font: 'bold 260px "DejaVu Sans", sans-serif' });
  note.position.set(0, -0.0075, 0.2); note.rotation.set(PI / 2, 0, 0);
  s.crumbs = [];
  for (let i = 0; i < 14; i++) s.crumbs.push(s.prim('sphere', [0.005 + 0.005 * rnd(i)], { color: i % 3 ? DOUGH : CRUST, rough: 1, parent: box, pos: [(rnd(i + 2) - 0.5) * 0.26, 0.017, (rnd(i + 7) - 0.5) * 0.26], cast: false }));
  // the last slice, lying in the box (flat: lay the standing slice down)
  s.sliceBox = slice(s); box.add(s.sliceBox); s.sliceBox.position.set(0.06, 0.03, 0.02); s.sliceBox.rotation.set(-PI / 2, 0, rad(-62));
  s.rest.set(s.sliceBox, { p: s.sliceBox.position.clone(), q: s.sliceBox.quaternion.clone(), s: s.sliceBox.scale.clone(), v: true });
  // held slices: one per holder (a prop stays parented to the first arm that holds it)
  s.sliceD = slice(s); s.sliceB = slice(s); s.sliceL = slice(s); s.crustD = crust(s);
  // ---- Muffin (library cat), asleep; "z" floats up from him
  const cat = s.cat = s.lib.cat; const n = k => cat.getObjectByName(k);
  s.catN = { body: n('CatBody'), torso: n('CatTorso'), head: n('CatHead'), tail: n('CatTail'), legs: ['CatLegFL', 'CatLegFR', 'CatLegBL', 'CatLegBR'].map(n),
    eyeW: [n('CatEyeWhiteL'), n('CatEyeWhiteR')], pupils: [n('CatPupilL'), n('CatPupilR')] };
  s.zz = [0, 1, 2].map(i => { const z = s.label(s.scene, 'z', { w: 0.08, h: 0.08, color: '#ffffff', font: 'bold 700px "DejaVu Sans", sans-serif', emissive: 0.6 }); s.rest.set(z, { p: z.position.clone(), q: z.quaternion.clone(), s: z.scale.clone(), v: true }); return z; });
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'late', 'mine', 'notme', 'mom', 'cat', 'asleep', 'flip', 'never', 'dessert', 'gloat', 'hmm', 'expert', 'smiley', 'oops', 'busted', 'crusts', 'send'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
// Muffin: curled up asleep; eye = 0 shut, 0.55 one offended eye half open
function catPose(s, c, { eye = 0, look = 0, zz = true } = {}) {
  const N = s.catN, cat = s.cat; cat.visible = true;
  cat.position.set(CAT[0], 0, CAT[1]); cat.rotation.set(0, rad(CATF), 0); cat.scale.setScalar(CATS);
  const br = sin(c.T * 2.2) * 0.008;
  N.body.position.set(0, 0.1 + br, 0); N.body.rotation.set(0, 0, 0);
  N.torso.scale.set(1, 1 + br * 2, 1);
  N.head.rotation.set(rad(eye > 0 ? -14 : 4), rad(look), rad(eye > 0 ? 0 : 10));
  N.tail.rotation.set(rad(30), rad(70 + 6 * sin(c.T * 0.9)), 0);
  for (const l of N.legs) l.rotation.set(0, 0, rad(0));
  N.eyeW.forEach((w, i) => w.scale.set(1, i === 0 ? Math.max(0.06, eye) : 0.06, 1));
  N.pupils.forEach((p, i) => { p.scale.set(1, i === 0 ? Math.max(0.04, eye * 0.8) : 0.04, 1); p.visible = i === 0 && eye > 0.1; });
  s.zz.forEach((z, i) => {
    const u = ((c.T * 0.45 + i / 3) % 1); z.visible = zz && eye === 0;
    z.position.set(CAT[0] - 0.12 + 0.05 * sin(u * 6 + i), 0.3 + u * 0.32, CAT[1] + 0.05); z.scale.setScalar(0.6 + 0.8 * u); z.material.opacity = sin(u * PI); z.material.transparent = true;
  });
}
export function base(s, c) {
  const i = I[c.id];
  for (const nm of ['Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(nm); if (o) o.visible = false; }
  for (const { o, p } of s.tbl) { o.visible = true; o.position.set(p.x + TBL[0] - 0.3, p.y, p.z + TBL[1] + 0.7); }
  s.setClock('7:42');
  const lit = i >= I.mom; s.setLights(lit ? 1 : 0); s.setDoor(c.id === 'mom' ? 1 : 0);
  s.sliceBox.visible = false; s.sliceD.visible = s.sliceB.visible = s.sliceL.visible = s.crustD.visible = false;
  s.mom.group.visible = i >= I.mom;
  s.bean.group.visible = i >= I.mine;
  catPose(s, c);
}
// held props: slice in a hand (tip past the fist, face toward the camera); k = 1 whole, 0.5 one bite, 0 gone
function holdSlice(ch, g, k = 1, { off = -0.33, sc = 1.5, rx = -90, ry = 180, rz = -6 } = {}) {
  ch.hold('slice' + g.uuid, g, k > 0.02, 'R');
  g.position.set(0, off, 0.05); g.rotation.set(rad(rx), rad(ry), rad(rz)); g.scale.setScalar(sc); g.eat.scale.set(1, Math.max(0.02, k), 1);
  return ch;
}
const D_SL = { off: -0.33, sc: 1.6 / 1.12 }, B_SL = { off: -0.46, sc: 1.6 };
const sauce = (k, e) => ({ ...e, sauce: k });
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
const lookAtBox = (P, f) => yawTo(P, f, BOX);

export const beats = [
  // 1 ─ HOOK: night, the open pizza box ("FOR BEAN" in the lid). Dottie lifts the last slice (pepperoni SMILEY) and grins.
  //     Bean, off in the hall: "Dottie! Don't touch my PIZZA!"
  { id: 'hook', line: 'L01', music: 'sneak', pad: [0.07, 0.15], cutAt: ['w:touch-0.05'],
    shots: [hookCam, { ...dotCU, dist: 0.8, yaw: -18, pitch: 4 }],
    sfx: [{ at: 0.0, name: 'pop', gain: 0.4 }, { at: 'w:pizza', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const lift = smooth(seg(c.t, 0.0, 0.45));
      const d = s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [-8, 24, 0], armR: [lerp(98, 106, lift), 8, 0], torso: [lerp(6, 2, lift), 0, 0], head: [lerp(8, 2, lift), lerp(-10, 0, lift), 0] })
        .expr(c.t < c.w('touch') ? { eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0.3, 0.4] } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, 0] });
      holdSlice(d, s.sliceD, 1, D_SL);
    } },
  // 2 ─ "Too late." (whisper) -> CHOMP, chomp: two big bites, the slice is gone; sauce on her face, cheeks full
  { id: 'late', line: 'L02', pad: [0.05, 0.55], cutAt: ['w:late+0.4'],
    shots: [{ ...dotCU, dist: 0.7, yaw: 28, pitch: 2 }, twoCam],
    sfx: [{ at: 'w:late+0.05', name: 'chomp', gain: 0.8 }, { at: 'w:late+0.42', name: 'chomp', gain: 0.8 }, { at: -0.2, name: 'slurp', gain: 0.4 }],
    act(s, c) {
      const b1 = c.w('late') + 0.05, b2 = c.w('late') + 0.42, k = c.t < b1 ? 1 : c.t < b2 ? 0.5 : 0, chew = c.t > b1 ? sin(c.T * 16) * 3 : 0;
      const d = s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [-8, 24, 0], armR: [k > 0 ? 120 : 40, k > 0 ? -18 : 8, 0], torso: [2, 0, 0], head: [2 + chew, 0, 0] })
        .expr(sauce(c.t > b1 ? 1 : 0, c.t < b1 ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0] } : { eyes: 'happy', brows: 'raised', mouth: 'flat', blush: 0.5 }));
      holdSlice(d, s.sliceD, k, D_SL);
    } },
  // 3 ─ Bean runs in, sees the empty box: "My SLICE! That was MINE!"  Dottie, chewing, wipes her mouth with her arm (misses a dab)
  { id: 'mine', line: 'L03', pad: [0.1, 0.2], cutAt: ['w:slice+0.1', 'w:that-0.05'],
    shots: [{ pos: [0.1, 1.0, 0.95], look: [0.05, 0.6, -0.95], fov: 58, focus: 'bean' }, boxCam, beanCam],
    sfx: [{ at: 0.0, name: 'step', gain: 0.6 }, { at: 0.18, name: 'step', gain: 0.7 }, { at: 0.36, name: 'step', gain: 0.8 }, { at: 'w:slice', name: 'scratch', gain: 0.5 }, { at: 'w:mine', name: 'wah', gain: 0.4 }],
    act(s, c) {
      const run = easeOut(seg(c.t, 0, 0.55)), P = mix2(BIN, BR, run);
      s.bean.at(P[0], P[1], run < 1 ? faceTo(BIN, BR) : FB - 10).pose({ armL: [run < 1 ? 30 : 150, 25, 0], armR: [run < 1 ? -30 : 150, 25, 0], head: [10, run < 1 ? 0 : lookAtBox(BR, FB - 10) * 0.6, 0], ...(run < 1 ? walk(c, 1.2, 18) : {}) })
        .expr(c.t < c.w('slice') - 0.1 ? { eyes: 'open', brows: 'raised', mouth: 'smile' } : { eyes: 'shock', brows: 'worried', mouth: 'scream', look: [-0.3, -0.4] });
      const wipe = smooth(seg(c.t, c.w('that') - 0.3, c.w('that') + 0.1)) * (1 - smooth(seg(c.t, c.w('that') + 0.2, c.w('that') + 0.5)));
      const P2 = mix2(DB, DL, smooth(seg(c.t, 0.2, 0.8)));
      s.dottie.at(P2[0], P2[1], FD).pose({ armL: [-8, 24, 0], armR: [lerp(-8, 100, wipe), lerp(24, -45, wipe), 0], head: [4 + sin(c.T * 16) * 2, 0, 0] })
        .expr(sauce(c.t > c.w('that') ? SAUCE : 1, { eyes: 'half', brows: 'raised', mouth: 'flat', blush: 0.4, look: [0.6, 0] }));
    } },
  // 4 ─ cheeks still full, a dab of sauce on her face: "Wasn't me."
  { id: 'notme', line: 'L04', pad: [0.05, 0.25],
    shots: [{ ...dotCU, dist: 0.68, yaw: -14, pitch: 2 }],
    sfx: [{ at: 'w:me+0.2', name: 'squish', gain: 0.4 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 24, 0], armR: [-8, 24, 0], head: [4, -6, 6 * sin(c.t * 3)] })
        .expr(sauce(SAUCE, { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.5, look: [0.2, 0] }));
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [6, yawTo(BR, FB, DL) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
    } },
  // 5 ─ click: the light snaps on. Mom in the doorway: "Who ate Bean's SLICE?"
  { id: 'mom', line: 'L05', music: 'stop', pad: [0.25, 0.2], cutAt: ['w:slice-0.05'],
    shots: [{ on: 'mom', dist: 1.15, yaw: -8, pitch: 2, fov: 46 }, twoCam],
    sfx: [{ at: 0.02, name: 'click', gain: 0.8 }, { at: 0.05, name: 'creak', gain: 0.4 }, { at: 'w:slice', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.15, 0.45));
      momAt(s, MDOOR, FMD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 30, pt), lerp(30, 20, pt), 0], head: [-4, 0, 0], torso: [-4 * pt, 0, 0] })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.3, 0.3] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [6, yawTo(DL, FD, MDOOR) * 0.6, 0] }).expr(sauce(SAUCE, { eyes: 'happy', brows: 'raised', mouth: 'smile' }));
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [100, 10, 0], armR: [-8, 30, 0], head: [6, yawTo(BR, FB, MDOOR) * 0.6, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'frown' });
    } },
  // 6 ─ Dottie points at the sleeping cat: "The CAT did it!" -> Muffin opens ONE offended eye
  { id: 'cat', line: 'L06', music: 'spooky', pad: [0.05, 0.75], cutAt: ['w:it+0.25'],
    shots: [{ ...dotCam, dist: 0.8, yaw: -26 }, catCam],
    sfx: [{ at: 'w:cat', name: 'pop', gain: 0.6 }, { at: 'w:it+0.4', name: 'tick', gain: 0.5 }, { at: 'w:it+0.55', name: 'meow', gain: 0.35 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('cat') - 0.15, c.w('cat') + 0.05)), eye = smooth(seg(c.t, c.w('it') + 0.35, c.w('it') + 0.55)) * 0.55;
      catPose(s, c, { eye, look: eye > 0 ? -35 : 0 });
      s.dottie.at(DL[0], DL[1], FD + 18 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 92, pt), lerp(30, -6, pt), 0], head: [8, 10 * pt, 0] }).expr(sauce(SAUCE, { eyes: 'open', brows: 'raised', mouth: 'grin', look: [0.6, 0] }));
      momAt(s, MDOOR, FMD).pose({ ...HIPS, head: [-10, yawTo(MDOOR, FMD, CAT) * 0.7, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
      s.bean.at(BR[0], BR[1], FB).pose(HIPS).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
    } },
  // 7 ─ Mom, flat: "Muffin is ASLEEP."  (the cat's eye shuts again; z z z)
  { id: 'asleep', line: 'L07', pad: [0.05, 0.25], cutAt: ['w:asleep-0.05'],
    shots: [{ ...momCam, yaw: -12, dist: 1.1 }, { ...catCam, pos: [0.85, 0.48, -0.62], fov: 50 }],
    sfx: [{ at: 'w:asleep+0.3', name: 'squeak', gain: 0.25 }],
    act(s, c) {
      catPose(s, c, { eye: c.t < c.w('asleep') ? 0.55 * (1 - smooth(seg(c.t, c.w('asleep') - 0.5, c.w('asleep') - 0.1))) : 0, look: -35 });
      momAt(s, MDOOR, FMD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 70, smooth(seg(c.t, 0.05, 0.35))), 0, 0], head: [-6, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
      s.dottie.at(DL[0], DL[1], FD).pose(HIPS).expr(sauce(SAUCE, { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [-0.6, 0] }));
      s.bean.at(BR[0], BR[1], FB).pose(HIPS).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 8 ─ instant fake tears, the blame flips: "Then it was BEAN! He eats EVERYTHING!"  (peeks through her fingers at Mom)
  { id: 'flip', line: 'L08', pad: [0.05, 0.25], cutAt: ['w:bean+0.45'],
    shots: [dotCU, { ...beanCam, dist: 0.9, yaw: -10, pitch: 2 }],
    sfx: [{ at: 'w:bean', name: 'sting', gain: 0.45 }, { at: 'w:everything+0.6', name: 'tick', gain: 0.5 }],
    act(s, c) {
      const peek = c.t > c.w('everything') + 0.3, sob = sin(c.T * 18) * 3;
      s.dottie.at(DL[0], DL[1], FD - 15).pose({ armL: [150, 8, 0], armR: [peek ? 120 : 150, peek ? 30 : 8, 0], head: [-6 + sob, peek ? -12 : 0, 0], torso: [6 + sob * 0.5, 0, 0], auto: { blink: false } })
        .expr(sauce(SAUCE, peek ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.8, 0] } : { eyes: 'closed', brows: 'sad', mouth: 'scream', blush: 0.5 }));
      momAt(s, MDOOR, FMD).pose(HIPS).expr({ eyes: 'sad', brows: 'worried', mouth: 'frown' });
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [60, 20, 0], armR: [60, 20, 0], head: [8, yawTo(BR, FB, DL) * 0.6, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.5, 0] });
    } },
  // 9 ─ Bean: "I never even SAW it!"
  { id: 'never', line: 'L09', pad: [0.05, 0.2],
    shots: [beanCam],
    sfx: [{ at: 'w:saw', name: 'boing', gain: 0.35 }],
    act(s, c) {
      s.bean.at(BR[0], BR[1], FB - 15).pose({ armL: [110, 10 + sin(c.t * 11) * 10, 0], armR: [110, 10 - sin(c.t * 11) * 10, 0], head: [8, yawTo(BR, FB - 15, MDOOR) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.6, 0] });
      s.dottie.at(DL[0], DL[1], FD).pose(HIPS).expr(sauce(SAUCE, { eyes: 'happy', brows: 'raised', mouth: 'smile' }));
      momAt(s, MDOOR, FMD).pose(HIPS).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown' });
    } },
  // 10 ─ Mom walks over to Bean, points: "Bean. No dessert TONIGHT."
  { id: 'dessert', line: 'L10', music: 'stop', pad: [0.05, 0.25], cutAt: ['w:no-0.05'],
    shots: [{ pos: [-0.2, 1.75, 2.1], look: [0.3, 1.05, -0.5], fov: 62, focus: 'mom' }, { ...momCam, yaw: -20, dist: 1.1 }],
    sfx: [{ at: 0.05, name: 'step', gain: 0.5 }, { at: 0.35, name: 'step', gain: 0.5 }, { at: 'w:tonight', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const go = smooth(seg(c.t, 0, 0.6)), P = mix2(MDOOR, MP, go), pt = backOut(seg(c.t, c.w('no') - 0.2, c.w('no')));
      momAt(s, P, go < 1 ? faceTo(MDOOR, MP) : FMP).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, pt), lerp(30, 0, pt), 0], head: [-10, 0, 0], ...(go > 0 && go < 1 ? walk(c, 0.8, 9) : {}) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.2, 0.5] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [14, 0, 0] }).expr(c.t > c.w('tonight') ? { eyes: 'sad', brows: 'sad', mouth: 'frown' } : { eyes: 'shock', brows: 'worried', mouth: 'o' });
      s.dottie.at(DL[0], DL[1], FD + 20).pose(HIPS).expr(sauce(SAUCE, { eyes: 'half', brows: 'raised', mouth: 'smirk' }));
    } },
  // 11 ─ behind Mom's back Dottie licks her finger, whispering: "Mmm. So good."
  { id: 'gloat', line: 'L11', music: 'comedy', pad: [0.05, 0.2], cutAt: ['w:so-0.05'],
    shots: [backCam, dotCU],
    sfx: [{ at: 'w:mmm', name: 'slurp', gain: 0.4 }, { at: 'w:good', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      momAt(s, MP, FMP).pose({ armL: [-8, 30, 0], armR: [70, 0, 0], head: [-10, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      const lick = smooth(seg(c.t, 0.0, 0.3));
      s.dottie.at(DL[0], DL[1], FD + 10).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 108, lick), lerp(30, -38, lick), 0], head: [8, 10, 8 * sin(c.t * 3)] })
        .expr(sauce(SAUCE, { eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0.6, -0.2] }));
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [14, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
    } },
  // 12 ─ [REHOOK] Mom bends over the empty box, sees her own note in the lid, thinks: "Hmm. I made that slice SPECIAL."
  { id: 'hmm', line: 'L12', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:i-0.05', 'w:special-0.05'],
    shots: [{ ...momCam, yaw: -24, dist: 1.0, pitch: 2 }, boxCam, { ...momCam, yaw: -16, dist: 0.9, pitch: 0 }],
    sfx: [{ at: 'w:hmm', name: 'tick', gain: 0.5 }, { at: 'w:special', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const bend = smooth(seg(c.t, 0.0, 0.5)) * (1 - smooth(seg(c.t, c.w('special') - 0.2, c.w('special') + 0.2)));
      momAt(s, MP, lerp(FMP, faceTo(MP, BOX), bend)).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 90, 1 - bend), -20, 0], head: [lerp(-8, 14, bend), 0, 8 * (1 - bend)], torso: [26 * bend, 0, 0] })
        .expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.3, 0.5] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [16, yawTo(BR, FB, MP) * 0.5, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'flat', look: [-0.3, 0.4] });
      s.dottie.at(DL[0], DL[1], FD + 20).pose(HIPS).expr(sauce(SAUCE, { eyes: 'half', brows: 'worried', mouth: 'flat', look: [0.5, 0] }));
    } },
  // 13 ─ Mom, sly, looking from one kid to the other: "Only a pizza EXPERT would know what was on it."  Bean shrugs.
  { id: 'expert', line: 'L13', music: 'spooky', pad: [0.05, 0.3], cutAt: ['w:expert+0.3'],
    shots: [{ ...momCam, yaw: -30, dist: 1.05 }, { pos: [0.0, 1.0, 0.7], look: [0.0, 0.62, -1.0], fov: 52, focus: [0, 0.6, -0.85] }],
    sfx: [{ at: 'w:expert', name: 'ding', gain: 0.3 }],
    act(s, c) {
      const sw = smooth(seg(c.t, c.w('know') - 0.2, c.w('know') + 0.4));
      momAt(s, MP, lerp(FMP, FMPD, sw)).pose({ armL: [-8, 30, 0], armR: [80, -20, 0], head: [-6, 0, 6] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.3, 0.3] });
      const shrug = smooth(seg(c.t, c.w('expert') + 0.4, c.w('expert') + 0.8));
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [lerp(-8, 50, shrug), lerp(30, 60, shrug), 0], armR: [lerp(-8, 50, shrug), lerp(30, 60, shrug), 0], head: [8, 0, 10 * shrug] }).expr({ eyes: 'open', brows: 'worried', mouth: 'flat' });
      const perk = smooth(seg(c.t, c.w('expert'), c.w('expert') + 0.3));
      s.dottie.at(DL[0], DL[1], FD + 20).pose({ ...HIPS, head: [6 - 6 * perk, 0, 0] }).expr(sauce(SAUCE, perk > 0.5 ? { eyes: 'wide', brows: 'raised', mouth: 'grin', look: [0.5, 0] } : { eyes: 'half', brows: 'worried', mouth: 'flat' }));
    } },
  // 14 ─ Dottie's hand shoots up, show-off: "Easy! A pepperoni SMILEY face! I'm the BEST!"
  { id: 'smiley', line: 'L14', pad: [0.05, 0.3], cutAt: ['w:pepperoni-0.05', 'w:im-0.05'],
    shots: [{ ...dotCam, dist: 0.9, yaw: -16, pitch: 4 }, { ...dotCU, dist: 0.68 }, threeCam],
    sfx: [{ at: 0.02, name: 'whoosh', gain: 0.6 }, { at: 'w:smiley', name: 'sparkle', gain: 0.4 }, { at: 'w:best', name: 'kaching', gain: 0.35 }],
    act(s, c) {
      const up = backOut(seg(c.t, 0, 0.2)), hop = c.t > c.w('best') ? Math.abs(sin((c.t - c.w('best')) * 10)) * 0.03 : 0;
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: c.t > c.w('im') ? [-8, 30, 0] : [-8, 24, 0], armR: [lerp(-8, 165, up), 20, 0], head: [-6, 0, 6 * sin(c.t * 4)], lift: hop })
        .expr(sauce(SAUCE, { eyes: 'happy', brows: 'raised', mouth: 'grin' }));
      momAt(s, MP, FMPD).pose({ ...HIPS, head: [-6, 0, 0] }).expr(c.t > c.w('smiley') ? { eyes: 'half', brows: 'raised', mouth: 'smirk' } : { eyes: 'open', brows: 'raised', mouth: 'flat' });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, DL) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
    } },
  // 15 ─ freeze. Her arm drops. "...Oops."
  { id: 'oops', line: 'L15', music: 'stop', pad: [0.35, 0.3], cutAt: ['w:oops-0.05'],
    shots: [{ on: 'mom', dist: 1.05, yaw: 30, pitch: 0, fov: 44 }, { ...dotCU, dist: 0.66, yaw: -8, dolly: [0, 0, -0.05] }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.6 }, { at: 'w:oops', name: 'tick', gain: 0.6 }],
    act(s, c) {
      momAt(s, MP, FMPD).pose({ ...HIPS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      const drop = smooth(seg(c.t, c.w('oops') - 0.2, c.w('oops') + 0.2));
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 20, 0], armR: [lerp(165, 10, drop), 20, 0], head: [6, 0, 0], auto: { blink: false } })
        .expr(sauce(SAUCE, c.t > c.w('oops') ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.2, 0] } : { eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.2, 0] }));
      s.bean.at(BR[0], BR[1], FB).pose(HIPS).expr({ eyes: 'open', brows: 'raised', mouth: 'smile' });
    } },
  // 16 ─ Bean points with both hands: "BUSTED!"
  { id: 'busted', line: 'L16', music: 'comedy', pad: [0.05, 0.25],
    shots: [{ ...beanCam, dist: 0.9, yaw: 18, pitch: 2, shake: 0.2 }],
    sfx: [{ at: 'w:busted', name: 'boing', gain: 0.6 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.18)), hop = Math.abs(sin(c.t * 10)) * 0.04 * (c.t < 0.7 ? 1 : 0);
      s.bean.at(BR[0], BR[1], FB - 20).pose({ armL: [lerp(-8, 90, pt), lerp(30, 0, pt), 0], armR: [lerp(-8, 90, pt), 0, 0], head: [8, yawTo(BR, FB - 20, DL) * 0.8, 0], lift: hop }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      momAt(s, MP, FMPD).pose(HIPS).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 20, 0], armR: [20, 20, 0] }).expr(sauce(SAUCE, { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true }));
    } },
  // 17 ─ Mom steps between them: hands Dottie a bare CRUST ("Dottie. Crusts ONLY. All week.") and Bean a fresh smiley slice from behind her back
  { id: 'crusts', line: 'L17', music: 'stop', pad: [0.05, 0.3], cutAt: ['w:crusts-0.05', 'w:all-0.05'],
    shots: [{ pos: [0.05, 1.3, -1.62], look: [0.0, 0.85, -0.3], fov: 62, focus: 'mom' }, { ...dotCU, dist: 0.74, yaw: 40 }, { pos: [0.3, 0.96, 0.16], look: [0.31, 0.78, -0.8], fov: 54, focus: 'bean' }],
    sfx: [{ at: 0.05, name: 'step', gain: 0.5 }, { at: 'w:crusts', name: 'pop', gain: 0.5 }, { at: 'w:only', name: 'wah', gain: 0.4 }, { at: 'w:all', name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      const go = smooth(seg(c.t, 0, 0.5)), P = mix2(MP, MG, go), give = c.t > c.w('crusts'), gift = c.t > c.w('all') - 0.1;
      momAt(s, P, go < 1 ? faceTo(MP, MG) : FMG).pose({ armL: [give ? 70 : -8, give ? 40 : 30, 0], armR: [gift ? 70 : -8, 40, 0], head: [-10, gift ? -25 : 25, 0], ...(go > 0 && go < 1 ? walk(c, 0.8, 9) : {}) })
        .expr(gift ? { eyes: 'happy', brows: 'raised', mouth: 'smile' } : { eyes: 'angry', brows: 'angry', mouth: 'frown' });
      const d = s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 20, 0], armR: [give ? 60 : -8, 10, 0], head: [give ? 14 : 6, 0, 0] })
        .expr(sauce(SAUCE, give ? { eyes: 'sad', brows: 'sad', mouth: 'frown', look: [0, -0.6] } : { eyes: 'wide', brows: 'worried', mouth: 'teeth' }));
      if (give) { d.hold('crust', s.crustD, true, 'R'); s.crustD.position.set(0, -0.33, 0.04); s.crustD.rotation.set(0, 0, PI / 2); s.crustD.scale.setScalar(1.5 / 1.12); }
      const b = s.bean.at(BR[0], BR[1], gift ? 0 : FB).pose({ armL: [-8, 30, 0], armR: [gift ? 104 : -8, gift ? 8 : 30, 0], head: [6, 0, 0], lift: gift ? Math.abs(sin((c.t - c.w('all')) * 9)) * 0.025 : 0 })
        .expr(gift ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'open', brows: 'raised', mouth: 'smile' });
      if (gift) holdSlice(b, s.sliceB, 1, B_SL);
      if (c.t > c.w('all') - 0.06) s.mom.group.visible = false;   // she has stepped back out of Bean's shot
    } },
  // 18 ─ Bean, slice up, to the viewer: "Send this to your slice-STEALING sister!"  "Follow for more!" on screen.
  //      Behind him, Dottie's hand creeps toward his slice ... (cut back to frame 1: Dottie lifting the slice)
  { id: 'send', line: 'L18', music: 'finale', pad: [0.05, 1.6], cutAt: ['w:sister+0.55'],
    shots: [{ pos: [0.3, 0.96, 0.16], look: [0.31, 0.78, -0.8], fov: 54, focus: 'bean' }, { pos: [0.4, 0.98, 0.3], look: [0.2, 0.78, -0.9], fov: 56, focus: 'bean' }],
    sfx: [{ at: 'w:send', name: 'pop', gain: 0.4 }, { at: 'w:sister+0.7', name: 'tick', gain: 0.4 }, { at: 'w:sister+1.1', name: 'tick', gain: 0.4 }],
    cards: [{ text: 'Follow for more!', at: -1.5, style: 'label' }],
    act(s, c) {
      const sis = c.w('sister');
      const b = s.bean.at(BR[0], BR[1], FB + 34).pose({ armL: [-8, 30, 0], armR: [104, 8, 0], head: [4, 0, 4 * sin(c.t * 3)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      holdSlice(b, s.sliceB, 1, B_SL);
      const creep = smooth(seg(c.t, sis + 0.6, c.dur - 0.1));
      s.dottie.group.visible = c.t > sis + 0.4;
      const d = s.dottie.at(DC[0], DC[1], faceTo(DC, BR)).pose({ armL: [-8, 20, 0], armR: [lerp(30, 85, creep), lerp(10, -10, creep), 0], torso: [10 + 10 * creep, 0, 0], head: [8, 0, 0] })
        .expr(sauce(SAUCE, { eyes: 'half', brows: 'angry', mouth: 'grin', look: [0.5, 0] }));
      d.hold('crust', s.crustD, false, 'R');
      s.mom.group.visible = false;
    } },
];
