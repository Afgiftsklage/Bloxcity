// dec02c — "When your sister eats Mom's SECRET chocolate"  (dec02b recipe: toy family, the cozy room at night with the tree, ~42 s)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Mom's secret chocolate box is empty. Dottie (chocolate all over her face) instantly blames Bean. Mom's breath test: Bean is minty,
// Dottie holds her breath until it bursts out as a brown cloud and a gold wrapper. Twist: Mom's backup stash (in a present under the tree)
// is empty too, and Bean was only minty because he brushed his teeth after eating it: toothbrush + wrapper behind his back. Loops to frame 1.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { QUALITY as Q } from '../../web/src/quality.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const TREE = [-0.25, -1.9];
const DL = [-0.42, -0.85], BR = [0.4, -0.8];                 // Dottie left, Bean right
const MM = [-0.98, -0.4];                                    // Mom next to Dottie
const MB = [0.95, -0.35], MD = MM;                           // breath test: Mom crosses to Bean's side, then back to her spot next to Dottie
const BK = [-0.05, -1.24], MK = [BK[0], BK[1] + 0.42];      // the backup stash: a red present under the tree; Mom's mark in front of it
const DOOR = [-1.5, 1.05];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;
const FM = faceTo(MM, [0, -0.8]);
const FMB = faceTo(MB, BR), FBM = FB + 44;           // Mom <-> Bean
const FMD = FM, FDM = FD - 10;           // Mom <-> Dottie
const FMK = faceTo(MK, BR);                                  // Mom at the present, looking at Bean
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const BACK = [-42, 12, 0];                                   // Bean's right arm hidden behind his back (toothbrush)
const CHOC = 0.75;                                           // Dottie's chocolate face before she wipes it; 0.12 = the dab she missed

// ---- shared camera setups
const twoCam = { pos: [0.0, 1.02, 1.55], look: [0.0, 0.6, -0.85], fov: 56, focus: 'dottie' };
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.15, yaw: -38, pitch: 4, fov: 46 };
const threeCam = { pos: [0.9, 1.3, 1.45], look: [-0.45, 0.8, -0.6], fov: 60, focus: 'dottie' };
const beanWide = { pos: [-0.7, 1.25, 1.45], look: [0.6, 0.75, -0.6], fov: 58, focus: 'bean' };           // mirror of threeCam: Bean + Mom on his side
const beanFront = { pos: [0.12, 0.8, 0.05], look: [0.42, 0.72, -0.8], fov: 46, focus: 'bean' };
const dotSide = threeCam;
const dotCU = { ...dotCam, dist: 0.66, yaw: -12, pitch: 2 };          // Dottie's 3/4 face while she faces Mom (front-right of her, clear of Mom)
const momMD = { ...momCam, dist: 1.0, yaw: -42 };           // Mom bent over Dottie, 3/4 from her left

// ---- props built in code (setup runs once)
function gift(s, [w, h, d], col, rib, o = {}) {
  const g = s.prim('group', [], o);
  s.prim('box', [w, h, d], { color: col, rough: 0.55, parent: g });
  s.prim('box', [w * 1.03, h * 1.03, d * 0.17], { color: rib, rough: 0.4, parent: g });
  s.prim('box', [w * 0.17, h * 1.03, d * 1.03], { color: rib, rough: 0.4, parent: g });
  const b = Math.min(w, d) * 0.3;
  for (const sx of [-1, 1]) s.prim('box', [b, b * 0.42, b * 0.55], { color: rib, rough: 0.4, parent: g, pos: [sx * b * 0.5, h / 2 + b * 0.24, 0], rot: [0, 0, sx * 0.55] });
  return g;
}
const GOLD = '#e9b53a', CHOCO = '#4a2512';
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const transp = (m, op) => { m.material.transparent = true; m.material.opacity = op; m.material.depthWrite = false; return m; };
export function setup(s) {
  const keep = o => s.rest.get(o)?.s.copy(o.scale);       // reset() restores the scale captured at creation: re-capture after scaling a prim
  // ---- Christmas tree in front of the window (as in EP07-EP09, dec02b)
  const tree = s.tree = s.prim('group', [], { pos: [TREE[0], 0, TREE[1]] });
  s.prim('cyl', [0.06, 0.07, 0.3], { color: '#6b4226', rough: 0.8, parent: tree, pos: [0, 0.15, 0] });
  const layers = [[0.5, 0.56, 0.5], [0.4, 0.5, 0.85], [0.3, 0.46, 1.17], [0.19, 0.4, 1.47]];
  for (const [r, h, y] of layers) s.prim('cyl', [0, r, h], { color: '#2e8a4c', rough: 0.85, parent: tree, pos: [0, y, 0] });
  s.star = s.prim('group', [], { parent: tree, pos: [0, 1.73, 0] });
  for (const rz of [0, PI / 4]) s.prim('box', [0.15, 0.15, 0.035], { color: '#ffd84a', emissive: '#ffc93a', ei: 2.6, parent: s.star, rot: [0, 0, rz], cast: false });
  s.twinkle = [];
  const cols = ['#ff4a4a', '#ffd23a', '#4aa8ff', '#ff7fd0', '#ffffff', '#5dff8a'];
  layers.forEach(([r, h, y], li) => {
    const n = [9, 8, 6, 4][li];
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI + li * 0.9, f = 0.12 + 0.5 * ((k * 7 + li * 3) % 5) / 5, rr = r * (1 - f) + 0.012, py = y - h / 2 + f * h;
      if (k % 2 === 0) s.prim('sphere', [0.04], { color: ['#3f7fe0', '#f2b632', '#e04a9a', '#39b36b'][(k / 2 + li) % 4 | 0], rough: 0.25, metal: 0.4, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr] });
      else { const col = cols[(k + li * 2) % cols.length], m = s.prim('sphere', [0.022], { color: col, emissive: col, ei: 3, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr], cast: false }); s.twinkle.push({ m: m.material, ph: k * 1.7 + li * 2.3 }); }
    }
  });
  s.treeGlow = s.addLight('point', { color: '#ffc27a', distance: 4.5, pos: [0.05, 1.15, -1.25] });
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 });
    const c2 = cols[(k + 3) % cols.length], m2 = s.prim('sphere', [0.035], { color: c2, emissive: c2, ei: 3, pos: [x + 0.15, 1.24 - 0.12 * sin(k / 14 * PI), 2.36], cast: false }); s.twinkle.push({ m: m2.material, ph: k * 1.3 + 2 }); }
  gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-0.98, 0.13, -1.72], rot: [0, 0.3, 0] });
  gift(s, [0.26, 0.22, 0.24], '#ff7fb8', '#ffffff', { pos: [0.12, 0.11, -1.5], rot: [0, -0.25, 0] });
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.96, 0.33, -1.72], rot: [0, -0.3, 0] });

  // ---- the backup stash: a red present with a liftable lid; inside, only crumpled gold wrappers
  s.stash = s.prim('group', [], { pos: [BK[0], 0, BK[1]], rot: [0, 0, 0] });
  const SW = 0.3, SH = 0.2, SD = 0.24, wall = 0.012;
  s.prim('box', [SW, 0.01, SD], { color: '#3a1410', rough: 0.9, parent: s.stash, pos: [0, 0.03, 0] });                       // dark floor of the box
  for (const [w, d, x, z] of [[SW, wall, 0, SD / 2], [SW, wall, 0, -SD / 2], [wall, SD, SW / 2, 0], [wall, SD, -SW / 2, 0]]) s.prim('box', [w, SH, d], { color: '#d42a2a', rough: 0.5, parent: s.stash, pos: [x, SH / 2, z] });
  s.prim('box', [0.05, SH * 1.01, SD * 1.02], { color: GOLD, rough: 0.35, metal: 0.3, parent: s.stash, pos: [0, SH / 2, 0] });
  for (let i = 0; i < 7; i++) { const m = s.prim('sphere', [0.028 + 0.012 * rnd(i)], { color: GOLD, rough: 0.25, metal: 0.7, parent: s.stash, pos: [(rnd(i + 3) - 0.5) * 0.2, 0.05, (rnd(i + 7) - 0.5) * 0.14] }); m.scale.set(1, 0.45, 0.8); keep(m); }
  s.lid = s.prim('group', [], { parent: s.stash, pos: [0, SH, -SD / 2] });             // hinged at the back edge
  s.prim('box', [SW * 1.06, 0.035, SD * 1.06], { color: '#e03434', rough: 0.5, parent: s.lid, pos: [0, 0.017, SD / 2] });
  s.prim('box', [0.05, 0.037, SD * 1.08], { color: GOLD, rough: 0.35, metal: 0.3, parent: s.lid, pos: [0, 0.018, SD / 2] });
  for (const sx of [-1, 1]) s.prim('box', [0.07, 0.03, 0.04], { color: GOLD, rough: 0.35, metal: 0.3, parent: s.lid, pos: [sx * 0.035, 0.05, SD / 2], rot: [0, 0, sx * 0.55] });

  // ---- Mom's empty secret chocolate box (held upside down), and the crumb that falls out
  s.box = s.prim('group', []); s.scene.remove(s.box);
  s.prim('box', [0.2, 0.035, 0.14], { color: GOLD, rough: 0.3, metal: 0.55, parent: s.box });
  s.prim('box', [0.18, 0.004, 0.12], { color: '#2b140a', rough: 0.8, parent: s.box, pos: [0, 0.018, 0] });
  for (let k = 0; k < 6; k++) s.prim('cyl', [0.02, 0.02, 0.006], { color: '#5a3018', rough: 0.7, parent: s.box, pos: [-0.06 + 0.06 * (k % 3), 0.021, -0.03 + 0.06 * (k / 3 | 0)], cast: false });   // empty cups
  s.prim('box', [0.21, 0.002, 0.03], { color: '#c42a2a', rough: 0.4, parent: s.box, pos: [0, -0.018, 0] });
  s.crumbs = [0, 1, 2].map(i => s.prim('box', [0.012, 0.01, 0.01], { color: CHOCO, rough: 0.7, cast: false }));

  // ---- Bean's secret: a toothbrush (and a gold wrapper) behind his back
  s.brush = s.prim('group', []); s.scene.remove(s.brush);
  s.prim('cyl', [0.009, 0.009, 0.17], { color: '#4aa8ff', rough: 0.3, parent: s.brush, pos: [0, 0, 0] });
  s.prim('box', [0.018, 0.04, 0.02], { color: '#ffffff', rough: 0.9, parent: s.brush, pos: [0.0, 0.1, 0.012] });
  s.prim('box', [0.016, 0.03, 0.014], { color: '#bff5df', rough: 0.4, parent: s.brush, pos: [0.0, 0.1, 0.03] });        // a blob of mint toothpaste
  s.prim('box', [0.06, 0.004, 0.045], { color: GOLD, rough: 0.25, metal: 0.7, parent: s.brush, pos: [0.0, -0.05, 0.02], rot: [0.3, 0.4, 0.2] });

  // ---- breath effects: Bean's mint sparkles, Dottie's brown cloud, the wrapper that flies out
  s.mint = [];
  for (let i = 0; i < 18; i++) { const col = i % 3 ? '#9ff7d4' : '#e9fffb'; s.mint.push({ m: s.prim('sphere', [0.012 + 0.01 * rnd(i + 11)], { color: col, emissive: col, ei: 2.2, cast: false }), a: rnd(i + 1) * 2 * PI, d: rnd(i + 2), v: 0.6 + 0.6 * rnd(i + 4) }); }
  s.mintLight = s.addLight('point', { color: '#a6ffe0', distance: 0.9, pos: [0.5, 0.8, -0.6] });
  s.cloud = [];
  for (let i = 0; i < 16; i++) s.cloud.push({ m: transp(s.prim('sphere', [0.1], { color: i % 3 ? '#6b3a1e' : '#8a5530', rough: 1, cast: false }), 0.8), a: rnd(i + 21) * 2 * PI, d: rnd(i + 22), v: 0.7 + 0.5 * rnd(i + 23), r: 0.6 + 0.8 * rnd(i + 24) });
  s.wrapper = s.prim('box', [0.07, 0.004, 0.05], { color: GOLD, rough: 0.25, metal: 0.75, cast: false });
  s.handWrap = s.prim('box', [0.07, 0.004, 0.05], { color: GOLD, rough: 0.25, metal: 0.75, cast: false }); s.scene.remove(s.handWrap);
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'blame', 'asleep', 'face', 'whatface', 'test', 'mint', 'minty', 'hold', 'breathe', 'blast', 'beans', 'room', 'backup', 'huh', 'puff'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(n); if (o) o.visible = false; }
  s.setClock('8:15'); s.setLights(1); s.setDoor(1);
  s.box.visible = s.brush.visible = s.handWrap.visible = false;            // held props show only when a beat calls hold()
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = 5 + 0.6 * sin(c.T * 3.1);
  for (const cr of s.crumbs) cr.visible = false;
  for (const p of s.mint) p.m.visible = false; s.mintLight.intensity = 0;
  for (const p of s.cloud) p.m.visible = false;
  s.wrapper.visible = false;
  s.lid.rotation.x = i >= I.backup ? -(c.id === 'backup' ? 1.9 * easeOut(seg(c.t, c.w('backup') - 0.35, c.w('backup') + 0.1)) : 1.9) : 0;
  if (i >= I.huh) s.lid.rotation.x = -1.9;
  if (c.id === 'puff') s.lid.rotation.x = 0;                              // she let it drop shut (keeps the reveal shot clear)
}
// held props: k = 1 / character scale
function holdBox(ch, s, a, k, flip = PI, shake = 0) { ch.hold('box', s.box, true, 'R'); s.box.position.set(0, -0.44, 0.06); s.box.rotation.set(rad(a) + flip + shake, 0, shake * 0.6); s.box.scale.setScalar(k); return ch; }
function holdBrush(ch, s) { ch.hold('brush', s.brush, true, 'R'); s.brush.position.set(0, -0.42, 0.0); s.brush.rotation.set(rad(-42) + 0.3, 0, 0.4); s.brush.scale.setScalar(1); return ch; }
function holdWrap(ch, s, a, k) { ch.hold('wrap', s.handWrap, true, 'L'); s.handWrap.position.set(0, -0.45, 0.03); s.handWrap.rotation.set(rad(a) + PI / 2, 0, 0); s.handWrap.scale.setScalar(k); return ch; }
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
// Bean: right arm always behind his back (the toothbrush); choc on Dottie: before / after her wipe
const bean = (s, x, z, f, pose = {}, lift = 0) => holdBrush(s.bean.at(x, z, f, lift).pose({ armL: [-8, 30, 0], armR: BACK, ...pose }), s);
const dChoc = c => I[c.id] < I.face ? CHOC : 0.12;
// a point in front of a character's mouth, in world space
function mouthPt(ch, fwd = 0.16, up = -0.04) { const h = ch.headPos(), f = ch.facing(); return [h.x + sin(f) * fwd, h.y + up, h.z + cos(f) * fwd]; }

export const beats = [
  // 1 ─ HOOK: Mom shakes the empty gold box upside down: "WHO ate my SECRET chocolate?!"
  { id: 'hook', line: 'L01', music: 'play', pad: [0.1, 0.2], cutAt: ['w:chocolate-0.05'],
    shots: [{ ...momCam, dist: 1.0, yaw: -30, pitch: 6 }, threeCam],
    sfx: [{ at: 0.0, name: 'rattle', gain: 0.7 }, { at: 0.35, name: 'rattle', gain: 0.5 }, { at: 'w:secret', name: 'sting', gain: 0.4 }, { at: 'w:chocolate', name: 'thud', gain: 0.5 }],
    act(s, c) {
      const sh = sin(c.T * 26) * 0.25 * (1 - smooth(seg(c.t, 1.6, 2.0)));
      const m = momAt(s, MM, FM).pose({ armL: [60, 20, 0], armR: [100, 6, 0], head: [-8, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.3, 0.4] });
      holdBox(m, s, 100, 1 / 1.65, PI, sh);
      for (const [k, cr] of s.crumbs.entries()) { const u = seg(c.t, 0.15 + k * 0.35, 0.75 + k * 0.35); if (u > 0 && u < 1) { cr.visible = true; cr.position.set(MM[0] + 0.32 + 0.02 * k, lerp(1.0, 0.03, easeIn(u)), MM[1] + 0.12); cr.rotation.set(u * 9, u * 5, 0); } }
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [8, yawTo(DL, FD, MM) * 0.6, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', choc: CHOC, look: [-0.5, -0.2] });
      bean(s, BR[0], BR[1], FB, { head: [6, yawTo(BR, FB, MM) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [-0.6, -0.2] });
    } },
  // 2 ─ Dottie, instantly: "Bean did it!"  (her face is covered in chocolate)
  { id: 'blame', line: 'L02', pad: [0.05, 0.15],
    shots: [{ ...dotCam, dist: 0.8, yaw: -16 }],
    sfx: [{ at: 'w:bean', name: 'pop', gain: 0.6 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.2));
      s.dottie.at(DL[0], DL[1], FD + 8 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 86, pt), lerp(30, 4, pt), 0], head: [10, 0, 0], torso: [4 * pt, 0, 0] })
        .expr({ eyes: 'open', brows: 'raised', mouth: 'grin', choc: CHOC, look: [0.5, 0] });
      bean(s, BR[0], BR[1], FB).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.5, 0] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 3 ─ Bean: "I was ASLEEP!"
  { id: 'asleep', line: 'L03', pad: [0.05, 0.15],
    shots: [beanCam],
    sfx: [{ at: 'w:asleep', name: 'boing', gain: 0.5 }],
    act(s, c) {
      const a = c.w('asleep'), pt = backOut(seg(c.t, a - 0.15, a + 0.05)), hop = Math.abs(sin((c.t - a) * 11)) * 0.035 * (c.t > a && c.t < a + 0.45 ? 1 : 0);
      bean(s, BR[0], BR[1], FB, { armL: [lerp(-8, 150, pt), lerp(30, 30, pt), 0], head: [8, yawTo(BR, FB, MM) * 0.5, 0], torso: [-4 * pt, 0, 0] }, hop).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.5, -0.2] });
      s.dottie.at(DL[0], DL[1], FD + 8).pose({ armL: [-8, 30, 0], armR: [86, 4, 0], head: [10, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', choc: CHOC });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 4 ─ "Mom! LOOK at her face!"  -> CU of Dottie's chocolate face; as Mom turns, she wipes it off with her sleeve in a blur
  { id: 'face', line: 'L04', pad: [0.05, 0.55], cutAt: ['w:her-0.1'],
    shots: [{ ...beanCam, yaw: 10 }, { ...dotCam, dist: 0.62, yaw: -10, pitch: 2, dolly: [0, 0, -0.05] }],
    sfx: [{ at: 'w:mom', name: 'pop', gain: 0.5 }, { at: 'w:face', name: 'ding', gain: 0.6 }, { at: -0.5, name: 'whoosh', gain: 0.9 }, { at: -0.32, name: 'squeak', gain: 0.6 }],
    act(s, c) {
      const lk = c.w('look'), pt = backOut(seg(c.t, lk - 0.15, lk + 0.05)), wipeT = c.dur - 0.5, wipe = seg(c.t, wipeT, wipeT + 0.28), wiped = c.t > wipeT + 0.14;
      bean(s, BR[0], BR[1], FB - 10 * pt, { armL: [lerp(-8, 88, pt), lerp(30, 2, pt), 0], head: [8, yawTo(BR, FB, DL) * 0.8, 0], torso: [6 * pt, 0, 0] }).expr({ eyes: 'angry', brows: 'worried', mouth: 'scream', look: [-0.6, 0] });
      const sw = sin(sat(wipe) * PI);
      s.dottie.at(DL[0], DL[1], FD + 4).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 125, sw), lerp(30, -30, sat(wipe)), 0], head: [6 - 6 * sw, 18 * sw, 0], auto: { blink: false } })
        .expr(wiped ? { eyes: 'happy', brows: 'raised', mouth: 'smile', choc: 0.12, blush: 0.3 } : { eyes: 'shock', brows: 'raised', mouth: 'o', choc: 1, look: [0, 0] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * smooth(seg(c.t, c.w('face'), c.dur)), 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 5 ─ angelic: "What face?"  (one dab missed)
  { id: 'whatface', line: 'L05', pad: [0.05, 0.25],
    shots: [{ ...dotCam, dist: 0.7, yaw: -14, pitch: 2 }],
    sfx: [{ at: 0.02, name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [-8, 20, 0], armR: [-8, 20, 0], head: [6, yawTo(DL, FD - 6, MM) * 0.5, 10 * sin(c.t * 3)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', choc: 0.12, blush: 0.5 });
      bean(s, BR[0], BR[1], FB, { armL: [88, 2, 0], head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o', look: [-0.6, 0] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.4] });
    } },
  // 6 ─ "Okay. Everybody BREATHE on me."  (Mom bends down to kid height)
  { id: 'test', line: 'L06', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:everybody-0.05'],
    shots: [{ ...momCam, yaw: -45, dist: 1.05 }, threeCam],
    sfx: [{ at: 'w:okay', name: 'tick', gain: 0.5 }, { at: 'w:breathe', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const bend = smooth(seg(c.t, c.w('everybody') - 0.1, c.w('breathe')));
      momAt(s, MM, FM).pose({ armL: [lerp(-8, 50, bend), lerp(30, 10, bend), 0], armR: [lerp(-8, 50, bend), lerp(30, 10, bend), 0], head: [-12 + 20 * bend, 0, 0], torso: [32 * bend, 0, 0] })
        .expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.3, 0.4] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [6, yawTo(DL, FD, MM) * 0.7, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'flat', choc: 0.12, sweat: c.t > c.w('breathe'), look: [-0.5, -0.1] });
      bean(s, BR[0], BR[1], FB, { head: [8, yawTo(BR, FB, MM) * 0.6, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 7 ─ Bean: big inhale, then "Haaaah" — a puff of mint sparkles in Mom's face
  { id: 'mint', line: 'L07', music: 'blame', pad: [0.05, 0.2], focus: 'bean',
    shots: [beanFront, beanWide], cutAt: ['w:haaaah+0.1'],
    sfx: [{ at: 'w:haaaah', name: 'shimmer', gain: 0.8 }, { at: 'w:haaaah', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const h = c.w('haaaah'), inh = smooth(seg(c.t, 0.05, 0.55)) * (1 - smooth(seg(c.t, h - 0.1, h + 0.2))), blow = smooth(seg(c.t, h - 0.05, h + 0.25));
      const b = bean(s, BR[0], BR[1], FBM, { armL: [lerp(-8, -20, inh), 40 * inh, 0], head: [12 + 10 * inh - 6 * blow, 0, 0], torso: [-10 * inh + 10 * blow, 0, 0], squash: 1 + 0.06 * inh }).expr({ eyes: blow > 0.5 ? 'happy' : 'closed', brows: 'raised', mouth: blow > 0.5 ? 'o' : 'flat' });
      const m = momAt(s, MB, FMB).pose({ armL: [30, 14, 0], armR: [30, 14, 0], head: [6, 0, 0], torso: [36, 0, 0] }).expr(blow > 0.6 ? { eyes: 'happy', brows: 'raised', mouth: 'smile' } : { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0, 0.6] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [6, yawTo(DL, FD, BR) * 0.6, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'flat', choc: 0.12, sweat: true });
      if (c.t > h) {   // mint sparkles from Bean's mouth to Mom's face
        const A = mouthPt(s.bean), B = mouthPt(s.mom, 0.08, -0.02);
        for (const p of s.mint) { const u = sat((c.t - h) * p.v * 0.9 - p.d * 0.4); if (u <= 0 || u >= 1) continue; p.m.visible = true; const r = 0.03 + 0.12 * u;
          p.m.position.set(lerp(A[0], B[0], u) + sin(p.a + c.T * 3) * r, lerp(A[1], B[1], u) + cos(p.a * 1.3 + c.T * 2) * r * 0.7, lerp(A[2], B[2], u) + cos(p.a) * r); p.m.scale.setScalar(1 - 0.5 * u); }
        s.mintLight.position.set(lerp(A[0], B[0], 0.5), A[1] + 0.05, lerp(A[2], B[2], 0.5)); s.mintLight.intensity = 0.5 * (1 - sat((c.t - h) / 1.4));
      }
    } },
  // 8 ─ Mom: "Minty." (pleased) "...Dottie?"  -> Dottie, cheeks already puffed
  { id: 'minty', line: 'L08', pad: [0.05, 0.25], cutAt: ['w:dottie-0.05'],
    shots: [{ on: 'mom', dist: 1.05, yaw: 30, pitch: 0, fov: 46 }, { ...dotCam, dist: 0.72, yaw: -12 }],
    sfx: [{ at: 'w:minty', name: 'ding', gain: 0.4 }, { at: 'w:dottie', name: 'tick', gain: 0.6 }],
    act(s, c) {
      const d = c.w('dottie'), up = smooth(seg(c.t, 0.4, 0.9)), turn = smooth(seg(c.t, d - 0.25, d + 0.05));
      momAt(s, MB, FMB - 40 * turn).pose({ armL: [lerp(45, -8, up), lerp(10, 30, up), 0], armR: [lerp(45, -8, up), lerp(10, 30, up), 0], head: [lerp(6, -8, up), yawTo(MB, FMB - 40 * turn, DL) * turn, 0], torso: [lerp(36, 6, up), 0, 0] })
        .expr(turn > 0.5 ? { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.5, 0.3] } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
      bean(s, BR[0], BR[1], FBM, { head: [10, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [-8, 20, 0], armR: [-8, 20, 0], head: [4, yawTo(DL, FD - 10, MB) * 0.7, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'puff', choc: 0, blush: 0.3, look: [0.5, -0.1] });
    } },
  // 9 ─ Mom bends over Dottie; Dottie holds her breath and shakes her head: "Mm-mm!"
  { id: 'hold', line: 'L09', pad: [0.05, 0.2], cutAt: ['w:mmmm-0.05'],
    shots: [dotSide, dotCU],
    sfx: [{ at: 'w:mmmm', name: 'squeak', gain: 0.3 }],
    act(s, c) {
      const mm = c.w('mmmm'), no = c.t > mm ? sin((c.t - mm) * 16) * 22 * (1 - sat((c.t - mm - 0.6) / 0.3)) : 0, red = 0.4 + 0.35 * sat(c.t / c.dur);
      s.dottie.at(DL[0], DL[1], FDM).pose({ armL: [-8, 15, 0], armR: [-8, 15, 0], head: [4, no, 0], torso: [-6, 0, 0], squash: 1.03, auto: { blink: false } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'puff', choc: 0, blush: red, sweat: true });
      momAt(s, MD, FMD).pose({ armL: [40, 10, 0], armR: [40, 10, 0], head: [6, yawTo(MD, FMD, DL) * 0.6, 0], torso: [26, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0, 0.6] });
      bean(s, BR[0], BR[1], FB, { head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, 0] });
    } },
  // 10 ─ "Dottie. BREATHE."  (Dottie: red, trembling)
  { id: 'breathe', line: 'L10', pad: [0.05, 0.2], cutAt: ['w:breathe-0.05'],
    shots: [momMD, { ...dotCam, dist: 0.52, yaw: -8, pitch: 3, shake: 0.35 }],
    sfx: [{ at: 'w:breathe', name: 'sting', gain: 0.4 }, { at: 'w:breathe', name: 'rumble', gain: 0.4 }],
    act(s, c) {
      const tr = sin(c.T * 40) * 0.006 * sat(c.t / c.dur), red = 0.75 + 0.25 * sat(c.t / c.dur);
      momAt(s, MD, FMD).pose({ armL: [40, 10, 0], armR: [lerp(40, 75, smooth(seg(c.t, 0.1, 0.35))), 10, 0], head: [8, yawTo(MD, FMD, DL) * 0.6, 0], torso: [26, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0, 0.5] });
      s.dottie.at(DL[0] + tr, DL[1], FDM).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [4, 0, 0], torso: [-8, 0, 0], squash: 1.05, auto: { blink: false } }).expr({ eyes: 'squint', brows: 'worried', mouth: 'puff', open: 1, choc: 0, blush: red, sweat: true });
      bean(s, BR[0], BR[1], FB, { head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, 0] });
    } },
  // 11 ─ "HAAAAAAH!" — a brown cloud blasts into Mom's face; a gold wrapper flies out
  { id: 'blast', line: 'L11', music: 'twist', pad: [0.05, 0.25], cutAt: ['w:haaaaaaah+0.85'],
    shots: [{ ...dotSide, shake: 0.2 }, momMD],
    sfx: [{ at: 'w:haaaaaaah', name: 'boom', gain: 0.8 }, { at: 'w:haaaaaaah', name: 'whoosh', gain: 1.0 }, { at: 'w:haaaaaaah', name: 'rumble', gain: 0.6 }, { at: -0.6, name: 'wah', gain: 0.4 }],
    act(s, c) {
      const h = c.w('haaaaaaah'), strain = sat(c.t / h), blow = smooth(seg(c.t, h - 0.05, h + 0.2)), tr = sin(c.T * 40) * 0.008 * strain * (1 - blow), hit = smooth(seg(c.t, h + 0.15, h + 0.4));
      s.dottie.at(DL[0] + tr, DL[1], FDM).pose({ armL: [lerp(-8, 40, blow), lerp(10, 60, blow), 0], armR: [lerp(-8, 40, blow), lerp(10, 60, blow), 0], head: [4 + 14 * blow, 0, 0], torso: [lerp(-8, 10, blow), 0, 0], squash: blow > 0 ? 1 - 0.04 * blow : 1.05, auto: { blink: false } })
        .expr(blow > 0.3 ? { eyes: 'closed', brows: 'raised', mouth: 'scream', choc: 0.12, blush: 0.6 } : { eyes: 'squint', brows: 'worried', mouth: 'puff', open: 1, choc: 0, blush: 1, sweat: true });
      momAt(s, MD, FMD).pose({ armL: [lerp(45, 30, hit), lerp(10, 50, hit), 0], armR: [lerp(45, 30, hit), lerp(10, 50, hit), 0], head: [lerp(8, 24, hit), 0, 0], torso: [lerp(34, 4, hit), 0, 0], lift: 0 })
        .expr(hit > 0.5 ? { eyes: 'wince', brows: 'worried', mouth: 'o', choc: 1 } : { eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0, 0.5] });
      bean(s, BR[0], BR[1], FB, { head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr(c.t > h ? { eyes: 'shock', brows: 'raised', mouth: 'o' } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, 0] });
      if (c.t > h - 0.05) {
        const A = mouthPt(s.dottie, 0.14), B = mouthPt(s.mom, 0.0, 0.0), tau = c.t - h;
        for (const p of s.cloud) { const u = sat(tau * p.v * 1.3 - p.d * 0.3); if (u <= 0) continue; p.m.visible = true; const spread = 0.05 + 0.3 * easeOut(u) * p.r;
          p.m.position.set(lerp(A[0], B[0], easeOut(u)) + sin(p.a) * spread, lerp(A[1], B[1], easeOut(u)) + cos(p.a * 1.7) * spread * 0.6 + 0.1 * u * u, lerp(A[2], B[2], easeOut(u)) + cos(p.a) * spread);
          p.m.scale.setScalar((0.25 + 1.4 * easeOut(u)) * p.r); p.m.material.opacity = 0.85 * (1 - sat((tau - 0.6) / 1.2)); }
        const w = sat(tau / 1.4), W = [A[0] + 0.25 * w + 0.05 * sin(tau * 9), A[1] + 0.55 * sin(sat(tau / 0.9) * PI * 0.8) - 0.35 * sat((tau - 0.6) / 0.8), A[2] + 0.18 * w];
        s.wrapper.visible = true; s.wrapper.position.set(...W); s.wrapper.rotation.set(tau * 7, tau * 4, tau * 5);
      }
    } },
  // 12 ─ Dottie, innocent again: "That was BEAN'S breath."  (cloud thinning; the wrapper flutters down in front of her)
  { id: 'beans', line: 'L12', pad: [0.05, 0.25],
    shots: [dotCU],
    sfx: [{ at: 'w:beans', name: 'pop', gain: 0.4 }, { at: -0.3, name: 'plink', gain: 0.5 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [-8, 20, 0], armR: [lerp(-8, 70, smooth(seg(c.t, c.w('beans') - 0.2, c.w('beans')))), 10, 0], head: [6, yawTo(DL, FD - 6, MD) * 0.4, 8] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', choc: 0.12, blush: 0.5 });
      momAt(s, MD, FMD).pose({ armL: [30, 50, 0], armR: [30, 50, 0], head: [10, 0, 0], torso: [8, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'frown', choc: 1, look: [0, 0.4] });
      bean(s, BR[0], BR[1], FB, { head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
      const A = mouthPt(s.dottie, 0.14), tau = 1.1 + c.t;
      for (const p of s.cloud) { if (p.d > 0.6) continue; p.m.visible = true; const sp = 0.35 * p.r + 0.05 * c.t; p.m.position.set(A[0] + 0.12 + sin(p.a) * sp, A[1] + 0.15 + cos(p.a * 1.7) * sp * 0.6 + 0.05 * c.t, A[2] + 0.1 + cos(p.a) * sp); p.m.scale.setScalar(1.6 * p.r); p.m.material.opacity = 0.35 * (1 - sat(c.t / 1.2)); }
      const u = sat(c.t / (c.dur - 0.3)); s.wrapper.visible = true;
      s.wrapper.position.set(A[0] + 0.1 + 0.06 * sin(c.t * 5), lerp(A[1] + 0.12, 0.03, easeIn(u)), A[2] + 0.12); s.wrapper.rotation.set(u < 1 ? 0.6 * sin(c.t * 6) : 0, c.t, u < 1 ? 0.5 * cos(c.t * 5) : 0);
    } },
  // 13 ─ Mom (brown face), wrapper held up as evidence: "Room. NOW."  Dottie trudges off.
  { id: 'room', line: 'L13', pad: [0.05, 0.7], cutAt: ['w:now-0.1'],
    shots: [{ on: 'mom', dist: 1.0, yaw: -34, pitch: 2, fov: 46 }, { ...threeCam, pos: [0.7, 1.35, 1.5], look: [-0.7, 0.6, -0.3] }],
    sfx: [{ at: 'w:room', name: 'tick', gain: 0.5 }, { at: 'w:now', name: 'sting', gain: 0.35 }, { at: 'w:now', name: 'wah', gain: 0.5 }, { at: -0.6, name: 'step', gain: 0.4 }, { at: -0.3, name: 'step', gain: 0.4 }],
    act(s, c) {
      const n = c.w('now'), pt = backOut(seg(c.t, n - 0.2, n)), go = seg(c.t, n + 0.15, c.dur + 0.4);
      const m = momAt(s, MD, FMD).pose({ armL: [120, 10, 0], armR: [lerp(-8, 85, pt), lerp(30, -40, pt), 0], head: [-6, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', choc: 1, look: [0.2, 0.4] });
      holdWrap(m, s, 120, 1 / 1.65);
      const P = mix2(DL, [-0.5, 0.55], easeIn(go)), f = go > 0 ? faceTo(DL, [-0.5, 0.55]) : FDM;
      s.dottie.at(P[0], P[1], f).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [-18, 0, 0], torso: [10, 0, 0], ...(go > 0 ? walk(c, 0.7, 9) : {}) }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', choc: 0.12 });
      bean(s, BR[0], BR[1], FB, { head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 14 ─ Mom sighs and goes to the tree: "Good thing I hid a backup."  -> the present: empty, only wrappers
  { id: 'backup', line: 'L14', music: 'stop', pad: [0.05, 0.5], cutAt: ['w:backup-0.45'],
    shots: [{ pos: [1.3, 1.6, 1.7], look: [-0.05, 0.95, -0.9], fov: 60, focus: 'mom' }, { pos: [BK[0] + 0.02, 0.72, BK[1] - 0.14], look: [BK[0], 0.03, BK[1] + 0.03], fov: 50, focus: [BK[0], 0.06, BK[1]], dolly: [0, -0.05, 0] }],
    sfx: [{ at: 0.1, name: 'step', gain: 0.4 }, { at: 0.5, name: 'step', gain: 0.4 }, { at: 0.9, name: 'step', gain: 0.4 }, { at: 'w:backup', name: 'creak', gain: 0.6 }, { at: -0.35, name: 'cricket', gain: 0.5 }],
    act(s, c) {
      const b = c.w('backup'), go = smooth(seg(c.t, 0.0, b - 0.5)), P = mix2(MD, MK, go), f = go < 1 ? faceTo(MD, MK) : 180, bend = smooth(seg(c.t, b - 0.6, b - 0.3));
      momAt(s, P, f).pose({ armL: [lerp(-8, 48, bend), 10, 0], armR: [lerp(-8, 48, bend), 10, 0], head: [-6 + 22 * bend, 0, 0], torso: [15 * bend, 0, 0], ...(go > 0 && go < 1 ? walk(c, 0.8, 9) : {}) })
        .expr(c.t > b + 0.2 ? { eyes: 'shock', brows: 'raised', mouth: 'o', choc: 1 } : { eyes: 'closed', brows: 'sad', mouth: 'flat', choc: 1 });
      s.dottie.hide();
      bean(s, BR[0], BR[1], FB + 30 * go, { head: [6, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.4, 0] });
    } },
  // 15 ─ Mom slowly straightens and turns: "Minty breath, huh? ...Bean?"  -> Bean in front, sweating, Mom behind him
  { id: 'huh', line: 'L15', pad: [0.05, 0.2], cutAt: ['w:bean-0.1'],
    shots: [{ pos: [1.1, 1.3, 0.12], look: [-0.05, 1.05, -0.83], fov: 50, focus: 'mom', dolly: [-0.08, 0, -0.06] }, { ...beanCam, dist: 0.8, yaw: 12, pitch: 0 }],
    sfx: [{ at: 'w:minty', name: 'tick', gain: 0.4 }, { at: 'w:huh', name: 'tick', gain: 0.4 }, { at: 'w:bean', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const up = smooth(seg(c.t, 0.0, 0.5)), turn = smooth(seg(c.t, 0.1, 0.8)), P = MK;
      momAt(s, P, lerp(180, FMK, turn)).pose({ armL: [lerp(48, -8, up), lerp(10, 30, up), 0], armR: [lerp(48, -8, up), lerp(10, 30, up), 0], head: [lerp(16, -10, up), 0, 0], torso: [lerp(15, 4, up), 0, 0] })
        .expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', choc: 1, look: [0.2, 0.3] });
      const b = c.w('bean'), sweat = c.t > b - 0.6;
      bean(s, BR[0], BR[1], FB + 20, { head: [6, 0, 0], auto: { blink: false } }).expr({ eyes: c.t > b ? 'wide' : 'open', brows: c.t > b ? 'worried' : 'raised', mouth: c.t > b ? 'teeth' : 'smile', sweat, look: [c.t > b - 0.8 ? 0.7 : 0, 0] });
    } },
  // 16 ─ Bean puffs his cheeks exactly like Dottie: "Mm-mm!"  -> behind his back: the toothbrush and a gold wrapper  -> loop to frame 1
  { id: 'puff', line: 'L16', music: 'finale', pad: [0.05, 0.35], cutAt: ['w:mmmm+0.25'],
    shots: [{ ...beanCam, dist: 0.62, yaw: 8, pitch: 2 }, { pos: [BR[0] - 0.62, 0.38, BR[1] - 0.78], look: [BR[0] - 0.1, 0.28, BR[1]], fov: 40, focus: [BR[0] - 0.06, 0.28, BR[1] - 0.12], dolly: [0, 0, 0.03] }],
    sfx: [{ at: 'w:mmmm', name: 'squeak', gain: 0.3 }, { at: 'w:mmmm+0.25', name: 'ding', gain: 0.7 }],
    act(s, c) {
      const mm = c.w('mmmm'), no = c.t > mm ? sin((c.t - mm) * 16) * 20 * (1 - sat((c.t - mm - 0.6) / 0.3)) : 0, red = 0.3 + 0.6 * sat(c.t / c.dur);
      bean(s, BR[0], BR[1], FB + 20, { head: [4, no, 0], torso: [-6, 0, 0], squash: 1.03, auto: { blink: false } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'puff', blush: red, sweat: true });
      momAt(s, MK, FMK).pose({ ...HIPS, head: [-12, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', choc: 1, look: [0.2, 0.3] });
      s.dottie.hide();
    } },
];
