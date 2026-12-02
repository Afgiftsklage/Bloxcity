// EP07 — "When your sister finds the HIDDEN presents"  (EP01 recipe: toy characters, the cozy room at night, ~48 s, Mom catches them)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s), w('word', nth) -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
// Christmas dressing is all code-built in setup(): tree, lights, presents, the giant present Mom hides in, her Santa hat, the "HOMEWORK" box.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const BIG = [0.3, -0.8], BW = 0.96, BH = 0.78, BD = 0.8;           // the giant present (where the table used to be)
const BOXTOP = [0.3, 0.84, -0.42];                                  // the gap under its lid
const TREE = [-0.25, -1.9];
const HW = [1.68, 0.52, -1.84];                                     // the HOMEWORK box on the right couch cushion
const DA = [-0.12, 0.55], BA = [0.42, 0.68];                        // part 1: kids face the camera, presents behind them
const D2 = [-0.1, 0.95], B2 = [0.45, 0.95];                         // part 2: kids face the giant present
const DH = [-0.34, -0.22];                                          // Dottie hugging the front-left corner of the giant present
const BC = [0.48, 1.3], DC = [0.2, 1.55], DS = [0.04, 1.33];        // part 3: Bean in front, Dottie behind him / beside him
const BP = [0.46, 1.5], DP = [0.06, 1.55];                          // both backed off when the lid pops
const MR = [1.0, -1.45];                                            // Mom next to the couch for the last beat
const REST = { A: [-1.2, 0.08, 0.3], B: [1.05, 0.08, 0.5], C: [-0.95, 0.08, -0.2], D: [-0.7, 0.08, 0.75] };   // where tossed presents end up
const FLOOR = { B: [0.12, 0.08, 0.05], C: [-0.42, 0.08, 0.02], D: [0.55, 0.08, 0.12] };                          // where they lie before they are picked up
const sin = Math.sin, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const along = (pts, u) => {          // position + heading along a polyline
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = sat(u) * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  return { p: mix2(pts[i], pts[i + 1], L[i] ? d / L[i] : 0), h: faceTo(pts[i], pts[i + 1]) };
};
const arc = (o, from, to, u, h) => o.position.set(lerp(from[0], to[0], u), lerp(from[1], to[1], u) + sin(sat(u) * PI) * h, lerp(from[2], to[2], u));
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const TOBOX = { b2: faceTo(B2, BIG), d2: faceTo(D2, BIG), bc: faceTo(BC, BIG), dc: faceTo(DC, BIG), ds: faceTo(DS, BIG), bp: faceTo(BP, BIG), dp: faceTo(DP, BIG) };

// ---- shared camera setups
const twoA = { pos: [0.15, 0.98, 2.14], look: [0.15, 0.68, 0.6], fov: 50 };                               // both kids from the front, presents behind
const twoC = { pos: [0.28, 1.0, -0.16], look: [0.3, 0.76, 1.4], fov: 52, focus: 'bean' };              // both kids seen from the giant present
const gapCU = { pos: [0.3, 0.6, 0.42], look: BOXTOP, fov: 40, focus: BOXTOP };
const hugCam = { pos: [1.3, 0.92, 0.85], look: [-0.12, 0.7, -0.32], fov: 44, focus: [-0.34, 0.8, -0.22] };

// ---- props built in code (setup runs once)
function gift(s, [w, h, d], col, rib, o = {}) {                     // wrapped box with a ribbon cross and a bow; origin = box centre
  const g = s.prim('group', [], o);
  s.prim('box', [w, h, d], { color: col, rough: 0.55, parent: g });
  s.prim('box', [w * 1.03, h * 1.03, d * 0.17], { color: rib, rough: 0.4, parent: g });
  s.prim('box', [w * 0.17, h * 1.03, d * 1.03], { color: rib, rough: 0.4, parent: g });
  const b = Math.min(w, d) * 0.3;
  for (const sx of [-1, 1]) s.prim('box', [b, b * 0.42, b * 0.55], { color: rib, rough: 0.4, parent: g, pos: [sx * b * 0.5, h / 2 + b * 0.24, 0], rot: [0, 0, sx * 0.55] });
  s.prim('sphere', [b * 0.22], { color: rib, rough: 0.4, parent: g, pos: [0, h / 2 + b * 0.14, 0] });
  return g;
}
export function setup(s) {
  // ---- Christmas tree in front of the window
  const tree = s.prim('group', [], { pos: [TREE[0], 0, TREE[1]] });
  s.prim('cyl', [0.06, 0.07, 0.3], { color: '#6b4226', rough: 0.8, parent: tree, pos: [0, 0.15, 0] });
  const layers = [[0.5, 0.56, 0.5], [0.4, 0.5, 0.85], [0.3, 0.46, 1.17], [0.19, 0.4, 1.47]];      // [radius, height, centre y]
  for (const [r, h, y] of layers) s.prim('cyl', [0, r, h], { color: '#2e8a4c', rough: 0.85, parent: tree, pos: [0, y, 0] });
  for (const rz of [0, PI / 4]) s.prim('box', [0.15, 0.15, 0.035], { color: '#ffd84a', emissive: '#ffc93a', ei: 2.6, parent: tree, pos: [0, 1.73, 0], rot: [0, 0, rz], cast: false });
  s.twinkle = [];
  const cols = ['#ff4a4a', '#ffd23a', '#4aa8ff', '#ff7fd0', '#ffffff', '#5dff8a'];
  layers.forEach(([r, h, y], li) => {
    const n = [9, 8, 6, 4][li];
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI + li * 0.9, f = 0.12 + 0.5 * ((k * 7 + li * 3) % 5) / 5, rr = r * (1 - f) + 0.012, py = y - h / 2 + f * h;
      if (k % 2 === 0) s.prim('sphere', [0.04], { color: ['#e33b3b', '#f2b632', '#3f7fe0', '#e04a9a'][(k / 2 + li) % 4 | 0], rough: 0.25, metal: 0.4, parent: tree, pos: [sin(a) * rr, py, Math.cos(a) * rr] });
      else { const col = cols[(k + li * 2) % cols.length], m = s.prim('sphere', [0.022], { color: col, emissive: col, ei: 3, parent: tree, pos: [sin(a) * rr, py, Math.cos(a) * rr], cast: false }); s.twinkle.push({ m: m.material, ph: k * 1.7 + li * 2.3 }); }
    }
  });
  s.treeGlow = s.addLight('point', { color: '#ffc27a', distance: 4.5, pos: [0.05, 1.15, -1.25] });
  // a second string of coloured bulbs on the front wall (the background of every shot that looks back at the kids)
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 });
    const c2 = cols[(k + 3) % cols.length], m2 = s.prim('sphere', [0.035], { color: c2, emissive: c2, ei: 3, pos: [x + 0.15, 1.24 - 0.12 * sin(k / 14 * PI), 2.36], cast: false }); s.twinkle.push({ m: m2.material, ph: k * 1.3 + 2 }); }

  // ---- the pile of (decoy) presents around the giant one
  gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-0.52, 0.13, -0.78], rot: [0, 0.2, 0] });
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.5, 0.33, -0.78], rot: [0, -0.3, 0] });
  gift(s, [0.36, 0.42, 0.34], '#ff7fb8', '#ffffff', { pos: [1.03, 0.21, -0.72], rot: [0, -0.15, 0] });
  gift(s, [0.2, 0.16, 0.2], '#3fa0e8', '#ffe066', { pos: [1.03, 0.5, -0.72], rot: [0, 0.4, 0] });
  gift(s, [0.3, 0.2, 0.26], '#3f6fe0', '#e8eef5', { pos: [0.66, 0.1, -0.2], rot: [0, 0.25, 0] });
  gift(s, [0.24, 0.3, 0.24], '#8a5be0', '#ffd23a', { pos: [0.98, 0.15, -0.12], rot: [0, -0.4, 0] });
  // hand-size presents: a free copy (floor / flying) and a held copy for each
  const small = { A: [[0.2, 0.16, 0.2], '#e33b3b', '#ffd23a'], B: [[0.22, 0.16, 0.2], '#3f8fe8', '#ffffff'], C: [[0.2, 0.16, 0.18], '#2fa85a', '#e33b3b'], D: [[0.18, 0.18, 0.18], '#f2c230', '#8a5be0'] };
  s.free = {}; s.held = {};
  for (const [k, [dim, col, rib]] of Object.entries(small)) { s.free[k] = gift(s, dim, col, rib, { pos: REST[k] }); s.held[k] = gift(s, dim, col, rib); s.scene.remove(s.held[k]); }

  // ---- the giant present: open box (four walls) + a hinged lid, so Mom can stand inside it
  const big = s.big = s.prim('group', [], { pos: [BIG[0], 0, BIG[1]] }), red = '#d8342c', gold = '#ffd24a', t = 0.03;
  s.prim('box', [BW, BH, t], { color: red, rough: 0.5, parent: big, pos: [0, BH / 2, BD / 2 - t / 2] });
  s.prim('box', [BW, BH, t], { color: red, rough: 0.5, parent: big, pos: [0, BH / 2, -BD / 2 + t / 2] });
  for (const sx of [-1, 1]) s.prim('box', [t, BH, BD - 2 * t], { color: red, rough: 0.5, parent: big, pos: [sx * (BW / 2 - t / 2), BH / 2, 0] });
  s.prim('box', [BW, t, BD], { color: '#8f1f1a', rough: 0.7, parent: big, pos: [0, t / 2, 0] });
  for (const sz of [-1, 1]) s.prim('box', [0.15, BH, 0.012], { color: gold, rough: 0.35, parent: big, pos: [0, BH / 2, sz * (BD / 2 + 0.005)] });
  for (const sx of [-1, 1]) s.prim('box', [0.012, BH, 0.15], { color: gold, rough: 0.35, parent: big, pos: [sx * (BW / 2 + 0.005), BH / 2, 0] });
  const lid = s.lid = s.prim('group', [], { parent: big, pos: [0, BH, -BD / 2] });                  // hinge on the back top edge
  s.prim('box', [BW + 0.07, 0.11, BD + 0.07], { color: red, rough: 0.5, parent: lid, pos: [0, 0.055, BD / 2] });
  s.prim('box', [0.15, 0.115, BD + 0.076], { color: gold, rough: 0.35, parent: lid, pos: [0, 0.055, BD / 2] });
  s.prim('box', [BW + 0.076, 0.115, 0.15], { color: gold, rough: 0.35, parent: lid, pos: [0, 0.055, BD / 2] });
  for (const sx of [-1, 1]) { s.prim('box', [0.3, 0.12, 0.15], { color: gold, rough: 0.35, parent: lid, pos: [sx * 0.15, 0.2, BD / 2], rot: [0, 0, sx * 0.5] });
    s.prim('box', [0.24, 0.02, 0.1], { color: gold, rough: 0.35, parent: lid, pos: [sx * 0.2, 0.118, BD / 2 + 0.16], rot: [0, sx * 0.5, 0] }); }
  s.prim('sphere', [0.07], { color: gold, rough: 0.35, parent: lid, pos: [0, 0.17, BD / 2] });
  s.prim('box', [BW - 0.08, 0.34, 0.01], { color: '#040404', rough: 1, parent: lid, pos: [0, -0.15, BD - 0.06], cast: false });   // darkness behind the eyes
  s.eyes = s.prim('group', [], { parent: lid, pos: [0, -0.1, BD - 0.045], visible: false });
  for (const sx of [-1, 1]) { s.prim('sphere', [0.052], { color: '#ffe24a', emissive: '#ffd93a', ei: 0.9, parent: s.eyes, pos: [sx * 0.12, 0, 0], cast: false });
    s.prim('sphere', [0.022], { color: '#000000', rough: 1, parent: s.eyes, pos: [sx * 0.12, 0, 0.043], cast: false }); }
  s.pupils = s.eyes.children.filter((_, i) => i % 2 === 1);
  s.eyeGlow = s.addLight('point', { color: '#ffd93a', distance: 3, parent: lid, pos: [0, -0.05, BD + 0.1] });

  // ---- Mom's Santa hat (always on in this episode)
  const hat = s.prim('group', [], { parent: s.mom.head, pos: [0, 0.232, 0], rot: [-0.06, 0, 0.1] });
  s.prim('cyl', [0.162, 0.162, 0.06], { color: '#ffffff', rough: 0.95, parent: hat, pos: [0, 0.03, 0] });
  s.prim('cyl', [0.012, 0.152, 0.27], { color: '#d8342c', rough: 0.8, parent: hat, pos: [0, 0.185, 0] });
  s.prim('sphere', [0.045], { color: '#ffffff', rough: 0.95, parent: hat, pos: [0, 0.335, 0] });
  s.mom.head.getObjectByName('Bun').visible = false;                // the bun would poke through the hat

  // ---- the boring box nobody opens
  const hw = s.hw = s.prim('group', [], { pos: HW }), card = '#b98a56', w = 0.5, h = 0.34, d = 0.36;
  s.prim('box', [w, h, 0.015], { color: card, rough: 0.9, parent: hw, pos: [0, h / 2, d / 2] });
  s.prim('box', [w, h, 0.015], { color: card, rough: 0.9, parent: hw, pos: [0, h / 2, -d / 2] });
  for (const sx of [-1, 1]) s.prim('box', [0.015, h, d], { color: card, rough: 0.9, parent: hw, pos: [sx * w / 2, h / 2, 0] });
  s.prim('box', [w, 0.015, d], { color: '#a3784a', rough: 0.9, parent: hw, pos: [0, 0.008, 0] });
  const lab = s.label(hw, ['HOMEWORK'], { w: 0.44, h: 0.13, color: '#2a1d12', font: 'bold 150px "DejaVu Sans", sans-serif' }); lab.position.set(0, h * 0.5, d / 2 + 0.009); lab.material.roughness = 0.9;
  s.hwLid = s.prim('group', [], { parent: hw, pos: [0, h, -d / 2] });
  s.prim('box', [w + 0.03, 0.02, d + 0.03], { color: '#c4955f', rough: 0.9, parent: s.hwLid, pos: [0, 0.01, d / 2] });
  s.prim('box', [0.07, 0.022, d + 0.032], { color: '#e9dcc0', rough: 0.6, parent: s.hwLid, pos: [0, 0.01, d / 2] });            // tape
  s.hwGold = s.prim('box', [w - 0.04, 0.01, d - 0.04], { color: '#ffd76a', emissive: '#ffcf4a', ei: 0, parent: hw, pos: [0, 0.06, 0], cast: false });
  s.hwGifts = [gift(s, [0.15, 0.14, 0.13], '#e33b3b', '#ffd23a', { parent: hw, pos: [-0.14, 0.15, 0.02], rot: [0, 0.3, 0] }),
    gift(s, [0.13, 0.18, 0.12], '#3f8fe8', '#ffffff', { parent: hw, pos: [0.02, 0.17, -0.04], rot: [0, -0.2, 0] }),
    gift(s, [0.14, 0.12, 0.14], '#2fa85a', '#ffd23a', { parent: hw, pos: [0.16, 0.14, 0.04], rot: [0, 0.5, 0] })];
  s.hwGlow = s.addLight('point', { color: '#ffd76a', distance: 3, parent: hw, pos: [0, 0.42, 0.05] });
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['hook', 'nopeek', 'shaking', 'socks1', 'robot', 'everything', 'thatone', 'biggest', 'shakeback', 'dontshake', 'peeking', 'blame', 'wokeme', 'pop', 'hoho', 'scream', 'real'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const TOSS_A = 1.67, TOSS_CD = 1.82, DROP_B = 3.55;                 // beat-local times (socks1, everything, robot)
export function base(s, c) {
  const i = I[c.id];
  for (const n of ['Cake', 'TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'BlanketLump']) s.obj(n).visible = false;
  const pile = s.obj('BlanketPile'); pile.position.set(-1.0, 0.03, -0.1); pile.rotation.set(0, 0.9, 0);          // the blanket the presents were under
  s.setClock('11:52');
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = 5 + 0.6 * sin(c.T * 3.1);
  // hand-size presents: on the floor, in a hand (the acts show the held copies), or tossed away
  const F = s.free;
  F.A.visible = i > I.socks1 || (i === I.socks1 && c.t >= TOSS_A);
  F.B.visible = i < I.socks1 || i > I.robot || (i === I.robot && c.t >= DROP_B); if (i < I.socks1) F.B.position.set(...FLOOR.B);
  for (const k of ['C', 'D']) { F[k].visible = i !== I.everything || c.t >= TOSS_CD; if (i < I.everything) F[k].position.set(...FLOOR[k]); }
  if (i < I.socks1) F.B.rotation.y = 0.5; if (i > I.socks1) F.A.rotation.set(0.2, 0.7, 1.57); if (i > I.everything) { F.C.rotation.set(1.57, 0.3, 0); F.D.rotation.y = 0.8; }
  // the giant present after the lid has popped: lid on the floor behind it
  if (i > I.pop) s.lid.visible = false;                              // it flew off; nobody misses it
  s.mom.hide();
  if (i === I.real) { s.bean.hide(); s.dottie.hide(); }
}
// one-handed / two-handed present in a character's hands
const inR = (ch, g, k = 1) => { ch.hold('g' + g.id, g, true, 'R'); g.position.set(0, -0.37, 0.03); g.rotation.set(0, 0, 0); g.scale.setScalar(k); return ch; };
const inL = (ch, g) => { ch.hold('g' + g.id, g, true, 'L'); g.position.set(0, -0.37, 0.03); g.rotation.set(0, 0, 0); return ch; };
const inBoth = (ch, g, f, reach = 0) => { ch.pose({ armL: [f, -14, 0], armR: [f, -14, 0] }).hold('g' + g.id, g, true, 'L'); g.position.set(-0.1, -0.31 - 0.15 * reach, 0.06 * (1 - reach)); g.rotation.set((rad(f) - 1.5) * (1 - reach), 0, 0); return ch; };
const lidOpen = (s, a) => { s.lid.rotation.x = -a; };
const boxEyes = (s, c, { open = 1, look = 0, glow = 1 } = {}) => {
  s.eyes.visible = true; s.eyes.scale.set(1, Math.max(0.12, open), 1);
  for (const p of s.pupils) p.position.x += look * 0.02;
  s.eyeGlow.intensity = 0.12 * glow;
};
function momInBox(s, lift = 0.27) { s.mom.group.visible = true; return s.mom.at(BIG[0], BIG[1], 0, lift); }
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };

export const beats = [
  // 1 ─ HOOK: Dottie with a present next to her face, the whole pile behind her
  { id: 'hook', line: 'L01', music: 'sneak',
    shots: [{ on: 'dottie', dist: 1.04, yaw: -8, pitch: 2, fov: 47, side: -0.1 }, { pos: [-0.5, 1.08, 2.12], look: [0.2, 0.66, -0.1], fov: 50, focus: [-0.12, 0.8, 0.55] }],
    sfx: [{ at: 0.02, name: 'sleigh', gain: 0.7 }, { at: 0.15, name: 'rattle', gain: 0.5 }, { at: 'w:presents', name: 'sparkle', gain: 0.7 }],
    act(s, c) {
      const pw = c.w('presents'), hd = c.w('hidden'), k = backOut(seg(c.t, pw - 0.08, pw + 0.22)), shk = seg(c.t, 0.1, 0.25) * (1 - seg(c.t, 0.85, 1.0)), low = smooth(seg(c.t, hd - 0.12, hd + 0.08));
      inR(s.dottie.at(DA[0], DA[1], 12), s.held.A).pose({ armR: [lerp(118, 62, low) + sin(c.T * 24) * 6 * shk, lerp(10, 8, low), 0], armL: [lerp(20, 150, k), lerp(10, 38, k), 0],
        torso: [6 * (1 - k), 0, 0], head: [4, 14 * (1 - k), 0], lift: Math.abs(sin(c.t * 8)) * 0.025 * (1 - k) + 0.05 * sin(sat(k) * PI) })
        .expr({ eyes: k > 0.5 ? 'happy' : 'wide', brows: 'raised', mouth: k > 0.5 ? 'grin' : 'whisper', blush: 0.5, look: [0.3 * (1 - k), 0] });
      s.bean.at(BA[0], BA[1], -14).pose({ armL: [10, 8, 0], armR: [10, 8, 0], head: [0, -18, 0] })
        .expr(k > 0.5 ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : { eyes: 'half', brows: 'neutral', mouth: 'flat', look: [-0.4, 0] });
    } },
  // 2 ─ "But Mom said NO peeking!"
  { id: 'nopeek', line: 'L02',
    shots: [{ on: 'bean', dist: 0.95, yaw: 8, pitch: 3 }, { on: 'bean', dist: 0.78, yaw: -16, pitch: 1 }],
    sfx: [{ at: 'w:no', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const no = c.w('no'), mom = c.w('mom'), k = seg(c.t, no - 0.25, no), wag = c.t > no && c.t < no + 0.8 ? sin((c.t - no) * 20) * 12 : 0;
      const door = smooth(seg(c.t, mom - 0.1, mom + 0.15)) * (1 - smooth(seg(c.t, no - 0.2, no)));
      s.bean.at(BA[0], BA[1], -14).pose({ armL: [lerp(10, 112, k), 22 + wag, 0], armR: [20, 6, 0], torso: [4, 0, 0], head: [2, lerp(-22, -58, door), 0] })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'whisper', sweat: true, look: [-0.5, 0] });
      inR(s.dottie.at(DA[0], DA[1], 12), s.held.A).pose({ armR: [58, 6, 0], armL: [6, 8, 0], head: [0, 20, 6] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.5, 0] });
    } },
  // 3 ─ "We're not peeking… we're SHAKING."
  { id: 'shaking', line: 'L03',
    shots: [{ on: 'dottie', dist: 0.95, yaw: 12, pitch: 3, fov: 42 }, { on: 'dottie', dist: 0.82, yaw: -16, pitch: 0, fov: 44 }],
    sfx: [{ at: 'w:shaking', name: 'rattle', gain: 0.8 }, { at: 2.5, name: 'rattle', gain: 0.7 }],
    act(s, c) {
      const w2 = c.w('were', 1), sh = c.w('shaking'), up = smooth(seg(c.t, w2 - 0.15, w2 + 0.2)), shk = seg(c.t, sh, sh + 0.1) * (1 - seg(c.t, sh + 0.85, sh + 1.0));
      const wag = c.t < w2 - 0.3 ? sin(c.t * 9) * 10 : 0;
      inR(s.dottie.at(DA[0], DA[1], 12), s.held.A).pose({ armR: [lerp(58, 120, up) + sin(c.T * 26) * 7 * shk, lerp(6, 14, up), 0], armL: [lerp(64, 12, up), 26 + wag, 0],
        torso: [0, 0, -5 * up], head: [2, lerp(16, 0, up), lerp(6, -12, up)] })
        .expr(shk > 0.3 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4 * (1 - up), 0] });
      s.bean.at(BA[0], BA[1], -14).pose({ armL: [40, -12, 0], armR: [40, -12, 0], head: [0, -22, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [-0.5, 0] });
    } },
  // 4 ─ "Hmm… socks."  (and over the shoulder it goes)
  { id: 'socks1', line: 'L04',
    shots: [{ on: 'dottie', dist: 0.9, yaw: 6, pitch: 3, fov: 42 }, twoA],
    sfx: [{ at: 0.3, name: 'squish', gain: 0.7 }, { at: 0.62, name: 'squish', gain: 0.6 }, { at: TOSS_A, name: 'whoosh', gain: 0.5 }, { at: TOSS_A + 0.42, name: 'thud', gain: 0.5 }],
    act(s, c) {
      const sw = c.w('socks'), down = smooth(seg(c.t, sw - 0.1, sw + 0.25)), toss = seg(c.t, TOSS_A - 0.22, TOSS_A), gone = c.t >= TOSS_A;
      const shk = seg(c.t, 0.25, 0.32) * (1 - seg(c.t, 0.8, 0.9));
      const d = s.dottie.at(DA[0], DA[1], 12).pose({ armR: [lerp(lerp(120, 62, down), 172, easeOut(toss)) + sin(c.T * 22) * 5 * shk, 14, 0], armL: [12, 10, 0], torso: [0, 0, -5 * (1 - down)], head: [-4 * down, 0, -12 * (1 - down)] });
      if (!gone) inR(d, s.held.A);
      d.expr(down > 0.5 ? { eyes: 'half', brows: 'sad', mouth: 'frown' } : { eyes: 'open', brows: 'skeptic', mouth: 'flat', look: [-0.6, -0.2] });
      if (gone) { const u = seg(c.t, TOSS_A, TOSS_A + 0.42); arc(s.free.A, [DA[0] - 0.25, 1.05, DA[1] - 0.1], REST.A, u, 0.35); s.free.A.rotation.set(u * 5, 0.7, 1.57 * u); }
      const duck = gone ? sin(seg(c.t, TOSS_A, TOSS_A + 0.4) * PI) : 0;
      inBoth(s.bean.at(BA[0], BA[1], -14), s.held.B, 58).pose({ head: [-8 * duck, -22, 0], squash: 1 - 0.06 * duck })
        .expr(duck > 0.2 ? { eyes: 'wince', brows: 'worried', mouth: 'teeth' } : { eyes: 'open', brows: 'worried', mouth: 'flat', look: [-0.5, 0] });
    } },
  // 5 ─ "Mine's a ROBOT! … No. Socks."
  { id: 'robot', line: 'L05',
    shots: [{ on: 'bean', dist: 1.0, yaw: -6, pitch: 2, fov: 44 }, { on: 'bean', dist: 0.8, yaw: 14, pitch: 6 }, { on: 'bean', dist: 0.68, yaw: 0, pitch: 1 }],
    sfx: [{ at: 0.2, name: 'rattle', gain: 0.6 }, { at: 'w:robot', name: 'sparkle', gain: 0.6 }, { at: 1.5, name: 'squish', gain: 0.8 }, { at: 'w:socks', name: 'wah', gain: 0.6 }, { at: DROP_B + 0.25, name: 'thud', gain: 0.4 }],
    act(s, c) {
      const rb = c.w('robot'), no = c.w('no'), sk = c.w('socks'), up = backOut(seg(c.t, rb - 0.05, rb + 0.2)) * (1 - smooth(seg(c.t, 1.3, 1.55)));
      const shk = seg(c.t, 0.15, 0.25) * (1 - seg(c.t, rb - 0.15, rb)), sq = sin(seg(c.t, 1.5, 1.85) * PI), sad = smooth(seg(c.t, no - 0.15, no + 0.1)), dead = seg(c.t, sk - 0.1, sk + 0.05), drop = c.t >= DROP_B;
      const b = s.bean.at(BA[0], BA[1], -14 + 14 * dead).pose({ lift: 0.05 * sin(sat(up) * PI) * (c.t < 1.2 ? 1 : 0), head: [10 * up - 10 * sad * (1 - dead), -20 * (1 - dead), 0], torso: [6 * sad * (1 - dead), 0, 0] });
      if (!drop) { inBoth(b, s.held.B, lerp(lerp(56, 178, up), 34, dead) + sin(c.T * 24) * 6 * shk, sat(up)); s.held.B.scale.set(1 - 0.22 * sq, 1 + 0.1 * sq, 1); }
      else { b.pose({ armL: [12, 10, 0], armR: [12, 10, 0] }); const u = seg(c.t, DROP_B, DROP_B + 0.3); arc(s.free.B, [BA[0] + 0.25, 0.45, BA[1] + 0.1], REST.B, u, 0.1); }
      b.expr(dead > 0.5 ? { eyes: 'half', brows: 'neutral', mouth: 'flat', look: [0, 0] } : sad > 0.5 ? { eyes: 'half', brows: 'sad', mouth: 'frown', look: [0, 0.4] }
        : c.t > 1.25 ? { eyes: 'open', brows: 'skeptic', mouth: 'flat', look: [0, 0.4] } : { eyes: up > 0.4 ? 'happy' : 'wide', brows: 'raised', mouth: 'grin', blush: 0.5 });
      s.dottie.at(DA[0], DA[1], 12).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [0, 24, 0] }).expr(c.t < 1.3 ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0.6, 0] } : { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.6, 0] });
    } },
  // 6 ─ "Why is EVERYTHING socks?!"  (a present in each hand, then both go flying)
  { id: 'everything', line: 'L06',
    shots: [{ on: 'dottie', dist: 1.0, yaw: 8, pitch: 2, fov: 46 }, twoA],
    sfx: [{ at: 0.25, name: 'squish', gain: 0.6 }, { at: 0.6, name: 'squish', gain: 0.6 }, { at: 0.95, name: 'squish', gain: 0.6 }, { at: TOSS_CD, name: 'whoosh', gain: 0.6 }, { at: TOSS_CD + 0.5, name: 'thud', gain: 0.5 }, { at: TOSS_CD + 0.62, name: 'thud', gain: 0.4 }],
    act(s, c) {
      const sk = c.w('socks'), thr = easeOut(seg(c.t, TOSS_CD - 0.2, TOSS_CD)), gone = c.t >= TOSS_CD, a = sin(c.t * 10.5) * 16 * (1 - thr);
      const d = s.dottie.at(DA[0], DA[1], 8).pose({ armR: [lerp(112 + a, 172, thr), 20, 0], armL: [lerp(112 - a, 172, thr), 20, 0], head: [8 * thr, 0, a * 0.5], lift: 0.05 * sin(sat(seg(c.t, TOSS_CD - 0.1, TOSS_CD + 0.3)) * PI) });
      if (!gone) { inR(d, s.held.C); inL(d, s.held.D); }
      else { const u = seg(c.t, TOSS_CD, TOSS_CD + 0.55); arc(s.free.C, [DA[0] - 0.3, 1.25, DA[1]], REST.C, u, 0.7); arc(s.free.D, [DA[0] + 0.3, 1.25, DA[1]], REST.D, seg(c.t, TOSS_CD, TOSS_CD + 0.66), 0.8); s.free.C.rotation.set(u * 6, 0.3, 0); s.free.D.rotation.set(0, 0.8, u * 6.28); }
      d.expr({ eyes: 'angry', brows: 'angry', mouth: c.t > sk - 0.05 ? 'scream' : 'teeth' });
      s.bean.at(BA[0], BA[1], -14).pose({ armL: [12, 10, 0], armR: [12, 10, 0], head: [gone ? 14 : 0, -20, 0] }).expr(gone ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.5] } : { eyes: 'half', brows: 'sad', mouth: 'frown', look: [-0.4, 0] });
    } },
  // 7 ─ "Not… THAT one."  (the kids have turned round: the giant present towers over them)
  { id: 'thatone', line: 'L07', focus: 'bean',
    shots: [{ on: 'bean', dist: 0.72, yaw: -10, pitch: -4, fov: 42 }, { pos: [0.18, 1.22, 2.1], look: [0.3, 0.62, -0.8], fov: 40, focus: [0.3, 0.7, -0.4], dolly: [0, -0.03, -0.2] }],
    sfx: [{ at: 'w:that', name: 'shimmer', gain: 0.7 }, { at: 1.3, name: 'sleigh', gain: 0.6 }],
    act(s, c) {
      const th = c.w('that'), k = backOut(seg(c.t, th - 0.2, th + 0.05));
      s.bean.at(B2[0], B2[1], TOBOX.b2).pose({ armL: [lerp(10, 104, k), lerp(8, 30, k), 0], armR: [10, 8, 0], head: [14, 0, 0], torso: [-4, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', blush: 0.4, look: [0, -0.4] });
      s.dottie.at(D2[0], D2[1], TOBOX.d2).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [16, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.4] });
    } },
  // 8 ─ "The BIGGEST one is MINE!"  (gasp, run, hug, shake)
  { id: 'biggest', line: 'L08',
    shots: [{ on: 'dottie', dist: 0.72, yaw: 6, pitch: -2, fov: 42 }, hugCam],
    sfx: [{ at: 0.15, name: 'pop', gain: 0.5 }, { at: 1.5, name: 'step', gain: 0.8 }, { at: 1.66, name: 'step', gain: 0.8 }, { at: 1.82, name: 'step', gain: 0.8 }, { at: 'w:mine', name: 'thud', gain: 0.6 }, { at: 2.3, name: 'rattle', gain: 0.5 }],
    act(s, c) {
      const one = c.w('one'), mine = c.w('mine'), gasp = backOut(seg(c.t, 0.12, 0.35)), run = smooth(seg(c.t, one, mine - 0.1)), hug = backOut(seg(c.t, mine - 0.12, mine + 0.1));
      const p = mix2(D2, DH, run), step = c.t * 9 * PI, moving = run > 0.02 && run < 0.98, rock = hug * sin((c.t - mine) * 13) * (c.t > mine ? 1 : 0);
      s.big.rotation.z = rad(2.6) * rock;
      s.dottie.at(p[0], p[1], lerp(TOBOX.d2, faceTo(DH, BIG), run), 0)
        .pose({ armL: [lerp(lerp(8, 150, gasp), 84, hug), lerp(30, 34, hug), 0], armR: [lerp(lerp(8, 150, gasp), 84, hug), lerp(30, 34, hug), 0], legL: moving ? sin(step) * 40 : 0, legR: moving ? -sin(step) * 40 : 0,
          torso: [10 * run, 0, 2 * rock], head: [lerp(14, 4, run), -50 * hug, 0], lift: moving ? Math.abs(sin(step)) * 0.04 : 0.04 * sin(sat(gasp) * PI) * (run === 0 ? 1 : 0) })
        .expr(hug > 0.5 ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.7 } : { eyes: 'wide', brows: 'raised', mouth: c.t < 0.7 ? 'o' : 'grin', blush: 0.6, look: [0, -0.3] });
      s.bean.at(B2[0], B2[1], TOBOX.b2).pose({ armL: [lerp(10, 70, run), 20, 0], armR: [10, 8, 0], head: [8, yawTo(B2, TOBOX.b2, p), 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o' });
    } },
  // 9 ─ …the present shakes BACK
  { id: 'shakeback', dur: 1.7, music: 'stop', focus: 'dottie',
    shots: [{ pos: [1.25, 1.05, 1.15], look: [-0.06, 0.6, -0.42], fov: 52, focus: [-0.34, 0.8, -0.22], shake: 0.5 }],
    sfx: [{ at: 0.4, name: 'rumble', gain: 0.7 }, { at: 0.42, name: 'rattle', gain: 1 }, { at: 0.7, name: 'rattle', gain: 1 }, { at: 0.98, name: 'rattle', gain: 0.9 }, { at: 1.3, name: 'sting', gain: 0.45 }],
    act(s, c) {
      const e = seg(c.t, 0.4, 0.5) * (1 - seg(c.t, 1.15, 1.28)), j = sin(c.t * 34) * e, hop = Math.abs(sin(c.t * 17)) * 0.04 * e, on = c.t > 0.4;
      s.big.rotation.z = rad(4.5) * j; s.big.position.y += hop; s.lid.rotation.x = -0.1 * Math.abs(j);
      s.dottie.at(DH[0] - 0.03 * j, DH[1], faceTo(DH, BIG), hop).pose({ armL: [84, 34, 0], armR: [84, 34, 0], torso: [10, 0, 4 * j], head: [4, -50, 3 * j], auto: { blink: !on } })
        .expr(on ? { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: c.t > 1.2 } : { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.7 });
      s.bean.at(B2[0], B2[1], TOBOX.b2).pose({ armL: [on ? 60 : 30, 20, 0], armR: [on ? 60 : 10, 20, 0], head: [8, yawTo(B2, TOBOX.b2, DH), 0], torso: [on ? -8 : 0, 0, 0] }).expr(on ? { eyes: 'shock', brows: 'worried', mouth: 'o' } : { eyes: 'wide', brows: 'worried', mouth: 'flat' });
    } },
  // 10 ─ "Dottie… presents don't shake BACK."
  { id: 'dontshake', line: 'L09', music: 'spooky',
    shots: [{ on: 'bean', dist: 0.8, yaw: -8, pitch: -2, fov: 42 }, twoC],
    sfx: [{ at: 0.3, name: 'step', gain: 0.5 }, { at: 0.62, name: 'step', gain: 0.5 }, { at: 0.94, name: 'step', gain: 0.5 }, { at: 1.26, name: 'step', gain: 0.5 }, { at: 'w:back', name: 'rattle', gain: 0.5 }],
    act(s, c) {
      const bk = c.w('back'), pt = seg(c.t, bk - 0.25, bk), walk = easeInOut(seg(c.t, 0.1, 1.55)), p = mix2(DH, DC, walk), step = c.t * 3.1 * PI, moving = walk > 0.02 && walk < 0.98;
      s.bean.at(BC[0], BC[1], TOBOX.bc).pose({ armL: [lerp(40, 96, pt), 22, 0], armR: [40, -10, 0], torso: [-6, 0, tremble(c, 0.5)], head: [6, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, -0.2] });
      s.dottie.at(p[0], p[1], lerp(faceTo(DH, BIG), TOBOX.dc, walk)).pose({ armL: [lerp(50, 62, walk), 4, 0], armR: [lerp(50, 62, walk), 4, 0], legL: moving ? -sin(step) * 22 : 0, legR: moving ? sin(step) * 22 : 0,
          torso: [-6 * (1 - walk), 0, tremble(c, 0.4)], head: [8, 0, -8 * walk], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [0, -0.2] });
      s.big.rotation.z = rad(1.5) * sin(c.t * 30) * seg(c.t, bk, bk + 0.1) * (1 - seg(c.t, bk + 0.3, bk + 0.45));
    } },
  // 11 ─ the lid lifts, two eyes in the dark: "Who… is… PEEKING?"
  { id: 'peeking', line: 'L10', speaker: 'box', focus: BOXTOP, cuts: 3,
    shots: [gapCU, twoC, { pos: [0.22, 0.76, 0.3], look: [0.3, 0.88, -0.42], fov: 50, focus: BOXTOP }],
    sfx: [{ at: 0.02, name: 'creak', gain: 0.6 }, { at: 0.08, name: 'sting', gain: 0.6 }, { at: 'w:who', name: 'rumble', gain: 0.6 }, { at: 'w:peeking', name: 'rumble', gain: 0.7 }],
    act(s, c) {
      const pk = c.w('peeking'), l = c.level('box'), open = 0.27 * easeOut(seg(c.t, 0.02, 0.4));
      lidOpen(s, open + 0.07 * l); boxEyes(s, c, { open: lerp(1, 0.45, smooth(seg(c.t, pk - 0.2, pk + 0.1))) * seg(c.t, 0.1, 0.3), look: sin(c.t * 2.4) * 0.8, glow: seg(c.t, 0.1, 0.4) });
      s.big.rotation.z = rad(0.8) * sin(c.T * 21) * l;
      s.bean.at(BC[0], BC[1], TOBOX.bc).pose({ armL: [70, -14, 0], armR: [70, -14, 0], torso: [-10, 0, tremble(c, 0.6)], head: [10, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true });
      s.dottie.at(DC[0], DC[1], TOBOX.dc).pose({ armL: [62, 4, 0], armR: [62, 4, 0], torso: [0, 0, tremble(c, 0.5)], head: [8, 0, -8], auto: { blink: false } })
        .expr({ eyes: 'wince', brows: 'worried', mouth: 'teeth' });
    } },
  // 12 ─ "It was BEAN! He MADE me!"
  { id: 'blame', line: 'L11', music: 'comedy',
    shots: [{ on: 'dottie', dist: 0.82, yaw: 10, pitch: -2, fov: 44 }, twoC],
    sfx: [{ at: 'w:bean', name: 'pop', gain: 0.6 }, { at: 'w:he', name: 'whoosh', gain: 0.5 }, { at: 1.6, name: 'squeak', gain: 0.7 }],
    act(s, c) {
      const bn = c.w('bean'), he = c.w('he'), pt = backOut(seg(c.t, bn - 0.15, bn + 0.05)), shove = easeOut(seg(c.t, he, he + 0.25)), bz = lerp(BC[1], BC[1] - 0.18, shove);
      lidOpen(s, 0.27); boxEyes(s, c, { open: 0.8, look: c.t < he ? -0.8 : 0.9 });
      s.dottie.at(DS[0], DS[1], TOBOX.ds + 8).pose({ armR: [lerp(lerp(40, 30, pt), 88, shove), lerp(lerp(10, 80, pt), 8, shove), 0], armL: [lerp(40, 88, shove), 6, 0], torso: [lerp(-8, 12, shove), 0, 0], head: [0, lerp(0, 36, pt) * (1 - shove), 0] })
        .expr({ eyes: 'wince', brows: 'worried', mouth: 'scream', sweat: true });
      s.bean.at(BC[0], bz, TOBOX.bc).pose({ armL: [lerp(70, 40, shove), 30 * shove, 0], armR: [lerp(70, 40, shove), 30 * shove, 0], torso: [lerp(-10, 14, sin(shove * PI)), 0, 0], head: [6, -52 * pt * (1 - shove), 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true, look: [pt * (1 - shove) * 0.7, 0] });
    } },
  // 13 ─ "WHAT?! You woke ME up!"
  { id: 'wokeme', line: 'L12',
    shots: [{ on: 'bean', dist: 0.74, yaw: -12, pitch: -2, fov: 44 }, { pos: [0.3, 1.0, -0.16], look: [0.28, 0.76, 1.3], fov: 54, focus: [0.48, 0.75, 1.1] }],
    sfx: [{ at: 'w:what', name: 'boing', gain: 0.5 }, { at: 'w:me', name: 'thud', gain: 0.5 }],
    act(s, c) {
      const wh = c.w('what'), you = c.w('you'), me = c.w('me'), up = backOut(seg(c.t, wh - 0.05, wh + 0.15)) * (1 - smooth(seg(c.t, you - 0.2, you))), self = backOut(seg(c.t, me - 0.12, me + 0.05)), turn = smooth(seg(c.t, wh, wh + 0.25));
      const bpos = [BC[0], BC[1] - 0.18], look = Math.floor(c.t * 1.6) % 2 ? 0.9 : -0.9;
      lidOpen(s, 0.27); boxEyes(s, c, { open: 0.8, look });
      s.bean.at(bpos[0], bpos[1], TOBOX.bc - 14 * turn).pose({ armL: [lerp(lerp(40, 150, up), 74, self), lerp(lerp(20, 34, up), -30, self), 0], armR: [lerp(lerp(40, 150, up), 74, self), lerp(lerp(20, 34, up), -30, self), 0],
          torso: [0, 0, 0], head: [4, -48 * turn, 0], lift: 0.05 * sin(sat(up) * PI) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.6 * turn, 0] });
      s.dottie.at(DS[0], DS[1], TOBOX.ds + 8).pose({ armL: [-14, 10, 0], armR: [-14, 10, 0], torso: [-4, 0, sin(c.t * 3) * 3], head: [10, 30, 6] })
        .expr({ eyes: 'closed', brows: 'raised', mouth: 'o' });
    } },
  // 14 ─ the lid flies off: Mom
  { id: 'pop', dur: 1.4, music: 'stop', focus: 'mom',
    shots: [{ pos: [0.3, 0.42, 1.28], look: [0.3, 1.22, -0.8], fov: 52, focus: [0.3, 1.3, -0.8], shake: 0.6, dolly: [0, 0, 0] }],
    sfx: [{ at: 0.05, name: 'click', gain: 0.7 }, { at: 0.38, name: 'pop', gain: 1 }, { at: 0.38, name: 'whoosh', gain: 0.7 }, { at: 0.42, name: 'boing', gain: 0.7 }, { at: 0.75, name: 'sleigh', gain: 0.9 }],
    act(s, c) {
      const T0 = 0.38, off = c.t >= T0, rise = backOut(seg(c.t, T0, T0 + 0.32)), pre = seg(c.t, 0.08, T0);
      if (!off) { lidOpen(s, 0.03 * Math.abs(sin(c.t * 40)) * pre); s.big.rotation.z = rad(1.2) * sin(c.t * 44) * pre; }
      else { const u = seg(c.t, T0, T0 + 0.7); s.lid.position.set(-1.2 * u, BH + 2.6 * u - 2.2 * u * u, -BD / 2 + 0.3 * u); s.lid.rotation.set(-0.4 - 5 * u, 0.6 * u, 0.5 * u); 
        momInBox(s, lerp(-0.55, 0.27, rise)).pose({ ...HIPS, armL: [lerp(150, -8, seg(c.t, T0 + 0.25, T0 + 0.5)), 30, 0], armR: [lerp(150, -8, seg(c.t, T0 + 0.25, T0 + 0.5)), 30, 0], head: [-6, 0, 0], squash: 1 + 0.06 * sin(seg(c.t, T0, T0 + 0.4) * PI), auto: { blink: false } })
          .expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0, 0.3] }); }
      s.bean.at(BP[0], BP[1], TOBOX.bp).pose({ armL: [10, 8, 0], armR: [10, 8, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
      s.dottie.at(DP[0], DP[1], TOBOX.dp).pose({ armL: [10, 8, 0], armR: [10, 8, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
    } },
  // 15 ─ "Ho. Ho. Ho."
  { id: 'hoho', line: 'L13', cuts: 3,
    shots: [{ on: 'mom', dist: 1.22, yaw: 0, pitch: -14, fov: 44, up: 0.02 }, { ...twoC, look: [0.26, 0.76, 1.5] }, { on: 'mom', dist: 1.12, yaw: 8, pitch: -10, fov: 40, up: 0.02 }],
    sfx: [{ at: 'w:ho', name: 'sleigh', gain: 0.6 }, { at: 1.5, name: 'sleigh', gain: 0.6 }, { at: 2.67, name: 'sleigh', gain: 0.6 }, { at: 2.67, name: 'thud', gain: 0.5 }],
    act(s, c) {
      const hs = [c.w('ho', 0), c.w('ho', 1), c.w('ho', 2)], nod = Math.max(...hs.map(h => sin(seg(c.t, h - 0.03, h + 0.4) * PI))), last = smooth(seg(c.t, hs[2] - 0.2, hs[2] + 0.1));
      momInBox(s).pose({ ...HIPS, torso: [5 * nod + 10 * last, 0, 0], head: [-8 - 6 * nod - 4 * last, 0, 6 * (1 - last)] })
        .expr({ eyes: 'half', brows: last > 0.5 ? 'angry' : 'skeptic', mouth: last > 0.5 ? 'smirk' : 'flat', look: [0, 0.35] });
      const pt = smooth(seg(c.t, 1.3, 1.7));
      s.bean.at(BP[0], BP[1], TOBOX.bp).pose({ armL: [20, 6, 0], armR: [lerp(20, 30, pt), lerp(6, 78, pt), 0], torso: [0, 0, tremble(c, 0.4)], head: [12, 0, 0], auto: { blink: false, idle: 0 } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, -0.4] });
      s.dottie.at(DP[0], DP[1], TOBOX.dp).pose({ armR: [20, 6, 0], armL: [lerp(20, 30, pt), lerp(6, 78, pt), 0], torso: [0, 0, tremble(c, 0.4)], head: [14, 0, 0], auto: { blink: false, idle: 0 } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, -0.4] });
    } },
  // 16 ─ AAAH! RUN!
  { id: 'scream', line: 'L14', also: [{ line: 'L15', at: 0.12 }], music: 'panic',
    shots: [{ ...twoC, look: [0.26, 0.78, 1.5], shake: 1, dolly: [0, 0, 0] }, { on: 'mom', dist: 1.3, yaw: -6, pitch: -12, fov: 44, up: 0.02 }],
    sfx: [{ at: 0.8, name: 'whoosh', gain: 0.8 }, ...[0.85, 0.98, 1.11, 1.24, 1.37, 1.5, 1.63, 1.76].map((at, k) => ({ at, name: 'step', gain: 1 - k * 0.09 })), { at: 2.0, name: 'doorslam', gain: 0.7 }],
    act(s, c) {
      const run = seg(c.t, 0.82, 1.9), step = c.t * 10 * PI, flail = sin(c.t * 30) * 22, jump = sin(sat(c.t / 0.35) * PI) * 0.12;
      const follow = smooth(seg(c.t, 0.8, 1.9)), slam = c.t > 2.0;
      momInBox(s).pose({ ...HIPS, torso: [10 * (1 - follow), 0, 0], head: [-10 * (1 - follow), -46 * follow, 0] }).expr({ eyes: 'half', brows: slam ? 'raised' : 'angry', mouth: 'smirk', look: [-0.7 * follow, 0.3 * (1 - follow)] });
      const bp = along([BP, [-0.5, 1.75], [-2.1, 1.7]], easeInOut(run)), dp = along([DP, [-0.8, 2.0], [-2.2, 1.95]], easeInOut(seg(c.t, 0.72, 1.8)));
      const drun = seg(c.t, 0.72, 1.8);
      s.bean.at(bp.p[0], bp.p[1], run > 0 ? bp.h : TOBOX.bp, run > 0 ? 0 : jump)
        .pose({ armL: [166 + flail, 16, 0], armR: [166 - flail, 16, 0], legL: run > 0.02 ? sin(step) * 46 : 0, legR: run > 0.02 ? -sin(step) * 46 : 0, torso: [run * 14, 0, 0], head: [10, 0, 0], lift: run > 0.02 ? Math.abs(sin(step)) * 0.05 : 0, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      s.dottie.at(dp.p[0], dp.p[1], drun > 0 ? dp.h : TOBOX.dp, drun > 0 ? 0 : jump)
        .pose({ armL: [166 - flail, 16, 0], armR: [166 + flail, 16, 0], legL: drun > 0.02 ? sin(step + 1) * 46 : 0, legR: drun > 0.02 ? -sin(step + 1) * 46 : 0, torso: [drun * 14, 0, 0], head: [10, 0, 0], lift: drun > 0.02 ? Math.abs(sin(step + 1)) * 0.05 : 0, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
    } },
  // 17 ─ button: "Shh… they NEVER find the real presents."  (the HOMEWORK box) → loops into "I found the hidden PRESENTS!"
  { id: 'real', line: 'L16', focus: 'mom', music: 'button', pad: [0.25, 0.6],
    shots: [{ on: 'mom', dist: 0.86, yaw: -6, pitch: 0, fov: 42 }, { pos: [1.55, 1.1, 0.55], look: [1.38, 0.95, -1.6], fov: 54, focus: [1.0, 1.2, -1.45] }, { pos: [1.75, 0.9, -0.02], look: [1.74, 0.82, -1.84], fov: 38, focus: [1.68, 0.75, -1.66], dolly: [0, 0, -0.16] }],
    sfx: [{ at: 0.3, name: 'sleigh', gain: 0.35 }, { at: 'w:find', name: 'creak', gain: 0.4 }, { at: 'w:real', name: 'sparkle', gain: 0.8 }, { at: 'w:presents', name: 'shimmer', gain: 0.8 }, { at: -0.9, name: 'sleigh', gain: 0.6 }],
    act(s, c) {
      const nv = c.w('never'), fd = c.w('find'), shh = smooth(seg(c.t, 0.1, 0.35)) * (1 - smooth(seg(c.t, nv - 0.25, nv))), open = easeOut(seg(c.t, fd - 0.1, fd + 0.45)), wink = seg(c.t, c.dur - 0.9, c.dur - 0.8), away = 1 - smooth(seg(c.t, c.w('presents') - 0.3, c.w('presents') - 0.05));
      s.hwLid.rotation.x = -1.35 * open; s.hwGold.material.emissiveIntensity = 0.9 * open; s.hwGlow.intensity = (0.5 + 0.06 * sin(c.T * 9)) * open;
      s.hwGifts.forEach((g, k) => { g.position.y += 0.24 * easeOut(seg(c.t, fd + 0.25 + k * 0.12, fd + 0.8 + k * 0.12)) + 0.012 * sin(c.T * 4 + k * 2); });
      s.mom.group.visible = true;
      s.mom.at(MR[0], MR[1], 10).pose({ armR: [lerp(-6, 118, shh), lerp(28, -24, shh), 0], armL: [lerp(-6, 10, open * away), lerp(28, 95, open * away), 0], torso: [4 * shh, -10 * open, 4 * open], head: [lerp(0, -6, open), 20 * open * (1 - wink), 4 * shh] })
        .expr(wink > 0.5 ? { eyes: 'happy', brows: 'raised', mouth: 'smirk' } : { eyes: 'half', brows: open > 0.5 ? 'raised' : 'skeptic', mouth: 'smirk', look: [open * 0.6 * (1 - wink), open * 0.3] });
    } },
];
