// dec02b — "When your sister tells Mom the story WAY worse"  (EP09 recipe: toy characters, the cozy room at night with the tree, ~45 s)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Bean spills ONE drop of hot chocolate. Dottie tells Mom; her version is shown as an "imagination" cutaway (warmer, more saturated grade):
// a hot-chocolate flood, a burning toaster, a shark. Mom's bait question makes Dottie knock Mom's own mug over: a real flood. Loops to frame 1.
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { QUALITY as Q } from '../../web/src/quality.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const TREE = [-0.25, -1.9];
const DL = [-0.42, -0.85], BR = [0.4, -0.8];                 // Dottie on the left (next to Mom), Bean on the right
const DROP = [0.2, -0.52];                                   // the one drop
const M1 = [-1.5, 1.05], MM = [-0.98, -0.4];                 // Mom: doorway / next to Dottie
const SPLAT = [-0.55, -0.45];                                // where Mom's mug lands
const H = 0.3;                                               // flood height in Dottie's version
const TOAST = [0.05, -0.3];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;                                     // kids half turned to each other, open to the room
const FM = faceTo(MM, [0, -0.8]);
const walk = (c, k = 1) => { const a = sin(c.T * 11) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };

// ---- shared camera setups
const twoCam = { pos: [0.0, 1.02, 1.55], look: [0.0, 0.6, -0.85], fov: 56, focus: 'dottie' };
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const dropCam = { pos: [DROP[0] - 0.08, 0.17, DROP[1] + 0.36], look: [DROP[0], 0.05, DROP[1]], fov: 38, focus: [DROP[0], 0.03, DROP[1]], dolly: [0.02, -0.02, -0.06] };
const momCam = { on: 'mom', dist: 1.15, yaw: -38, pitch: 4, fov: 46 };
const threeCam = { pos: [0.9, 1.3, 1.45], look: [-0.45, 0.8, -0.6], fov: 60, focus: 'mom' };
const dreamWide = { pos: [0.05, 1.2, 1.45], look: [0.0, 0.5, -0.85], fov: 60, focus: 'dottie', shake: 0.15 };
const toastCU = { pos: [TOAST[0] + 0.18, H + 0.32, TOAST[1] + 0.62], look: [TOAST[0], H + 0.12, TOAST[1]], fov: 42, focus: [TOAST[0], H + 0.1, TOAST[1]], shake: 0.25 };
const sharkCam = { pos: [0.3, 1.0, 1.35], look: [0.0, 0.62, -0.8], fov: 58, focus: [0.0, 0.6, -0.8], shake: 0.4 };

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
const COCOA = '#5b2f16';
function mug(s, r, col, parent) {                           // origin at the base
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [r, r * 0.88, r * 2.2], { color: col, rough: 0.35, parent: g, pos: [0, r * 1.1, 0] });
  s.prim('cyl', [r * 0.9, r * 0.9, 0.004], { color: COCOA, rough: 0.2, parent: g, pos: [0, r * 2.05, 0], cast: false });
  s.prim('box', [r * 0.3, r * 1.2, r * 0.9], { color: col, rough: 0.35, parent: g, pos: [r * 1.1, r * 1.1, 0] });
  s.prim('box', [r * 0.75, r * 0.25, r * 0.4], { color: '#ffffff', rough: 0.4, parent: g, pos: [0, r * 1.25, r * 0.95], cast: false });   // a white stripe
  return g;
}
export function setup(s) {
  const keep = o => s.rest.get(o)?.s.copy(o.scale);       // reset() restores the scale captured at creation: re-capture after scaling a prim
  s.grade0 = { sat: Q.grade.saturation, warm: Q.grade.warmth, vig: Q.grade.vignette };
  // ---- Christmas tree in front of the window (as in EP07-EP09)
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
  // presents under the tree (two of them float in Dottie's flood)
  s.gifts = [
    gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-0.98, 0.13, -1.72], rot: [0, 0.3, 0] }),
    gift(s, [0.26, 0.22, 0.24], '#ff7fb8', '#ffffff', { pos: [0.2, 0.11, -1.5], rot: [0, -0.25, 0] }),
    gift(s, [0.2, 0.16, 0.2], '#3f6fe0', '#e8eef5', { pos: [0.75, 0.08, -1.3], rot: [0, 0.4, 0] }),
  ];
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.96, 0.33, -1.72], rot: [0, -0.3, 0] });

  // ---- mugs: Bean's (held), Mom's (held, then flying, then on the floor)
  s.beanMug = mug(s, 0.036, '#d8323a'); s.scene.remove(s.beanMug);
  s.momMug = mug(s, 0.045, '#3f6fe0'); s.scene.remove(s.momMug);
  s.flyMug = mug(s, 0.045, '#3f6fe0');
  // ---- the one drop + Mom's big splash
  s.drop = s.prim('sphere', [0.036], { color: '#3a1a0a', rough: 0.04, metal: 0.25, pos: [DROP[0], 0.026, DROP[1]], cast: false }); s.drop.scale.set(1, 0.2, 1); keep(s.drop);
  s.dropLight = s.addLight('point', { color: '#fff1d8', distance: 0.5, pos: [DROP[0] - 0.05, 0.18, DROP[1] + 0.12] });
  s.dropGlint = s.prim('sphere', [0.005], { color: '#ffffff', emissive: '#ffffff', ei: 0, pos: [DROP[0] - 0.01, 0.036, DROP[1] + 0.01], cast: false });
  s.puddle = s.prim('cyl', [1, 1, 0.006], { color: COCOA, rough: 0.06, metal: 0.1, pos: [SPLAT[0], 0.027, SPLAT[1]], cast: false });
  s.splashDrops = [];
  const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 16; i++) s.splashDrops.push({ m: s.prim('sphere', [0.018 + 0.016 * rnd(i)], { color: COCOA, rough: 0.1, cast: false }), a: rnd(i + 5) * 2 * PI, v: 0.5 + 0.9 * rnd(i + 9), h: 0.25 + 0.5 * rnd(i + 13) });
  // ---- paper towel roll
  s.towel = s.prim('group', []); s.scene.remove(s.towel);
  s.prim('cyl', [0.045, 0.045, 0.17], { color: '#fbfaf5', rough: 0.9, parent: s.towel });
  s.prim('cyl', [0.016, 0.016, 0.172], { color: '#b08a5a', rough: 0.8, parent: s.towel });

  // ---- Dottie's version: the flood surface, the endless stream, the toaster on fire, the shark
  s.flood = s.prim('box', [4.7, 0.02, 4.7], { color: '#3a2012', rough: 0.14, metal: 0.12, pos: [0, H, 0], cast: false });
  s.ripples = [0, 1, 2].map(i => s.prim('cyl', [1, 1, 0.004], { color: '#8a4f2a', rough: 0.1, emissive: '#3a1a08', ei: 0.4, cast: false }));
  s.dreamMug = mug(s, 0.06, '#d8323a');
  s.stream = s.prim('cyl', [0.026, 0.034, 1], { color: COCOA, rough: 0.1, metal: 0.1, cast: false });
  s.toaster = s.prim('group', []);
  s.prim('box', [0.24, 0.16, 0.14], { color: '#c9ced6', rough: 0.2, metal: 0.85, parent: s.toaster, pos: [0, 0.08, 0] });
  for (const dx of [-0.05, 0.05]) s.prim('box', [0.035, 0.01, 0.1], { color: '#222', rough: 0.6, parent: s.toaster, pos: [dx, 0.162, 0] });
  s.toast = [-0.05, 0.05].map(dx => s.prim('box', [0.03, 0.11, 0.09], { color: '#2b1a10', rough: 0.9, parent: s.toaster, pos: [dx, 0.16, 0] }));
  s.flames = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 2 * PI, col = ['#ff5a1a', '#ffb21a', '#ff7a1a'][i % 3];
    s.flames.push({ m: s.prim('cyl', [0, 0.045 - 0.012 * (i % 3), 0.2], { color: col, emissive: col, ei: 1.2, parent: s.toaster, pos: [sin(a) * 0.07, 0.25, cos(a) * 0.04], cast: false }), ph: i * 1.9 });
  }
  s.fireLight = s.addLight('point', { color: '#ff8a3a', distance: 1.2, parent: s.toaster, pos: [0, 0.35, 0.15] });
  // the shark: body along +x, fin on top, jaws at the front
  const SG = '#5d6f86';
  s.shark = s.prim('group', []);
  const body = s.prim('sphere', [0.5], { color: SG, rough: 0.35, parent: s.shark }); body.scale.set(0.62, 0.22, 0.22); keep(body);
  const belly = s.prim('sphere', [0.5], { color: '#eef2f6', rough: 0.4, parent: s.shark, pos: [0.02, -0.035, 0] }); belly.scale.set(0.56, 0.17, 0.2); keep(belly);
  const fin = s.prim('cyl', [0, 0.11, 0.24], { color: SG, rough: 0.35, parent: s.shark, pos: [-0.02, 0.17, 0], rot: [0, 0, 0.35] }); fin.scale.set(1, 1, 0.22); keep(fin);
  const tail = s.prim('cyl', [0, 0.1, 0.22], { color: SG, rough: 0.35, parent: s.shark, pos: [-0.36, 0.06, 0], rot: [0, 0, 0.9] }); tail.scale.set(1, 1, 0.2); keep(tail);
  const tail2 = s.prim('cyl', [0, 0.08, 0.18], { color: SG, rough: 0.35, parent: s.shark, pos: [-0.36, -0.05, 0], rot: [0, 0, 2.3] }); tail2.scale.set(1, 1, 0.2); keep(tail2);
  s.prim('box', [0.12, 0.05, 0.13], { color: '#7a1020', rough: 0.6, parent: s.shark, pos: [0.25, -0.035, 0] });
  for (let k = 0; k < 5; k++) for (const sy of [-1, 1]) s.prim('cyl', [0, 0.009, 0.026], { color: '#ffffff', rough: 0.3, parent: s.shark, pos: [0.2 + 0.024 * k, -0.035 + sy * 0.012, -0.05 + 0.025 * k], rot: [sy > 0 ? PI : 0, 0, 0], cast: false });
  for (const sz of [-1, 1]) { s.prim('sphere', [0.022], { color: '#ffffff', rough: 0.3, parent: s.shark, pos: [0.21, 0.04, sz * 0.075] }); s.prim('sphere', [0.012], { color: '#111', rough: 0.2, parent: s.shark, pos: [0.225, 0.042, sz * 0.09] }); }
  s.sharkSplash = [];
  for (let i = 0; i < 12; i++) s.sharkSplash.push({ m: s.prim('sphere', [0.025 + 0.02 * rnd(i + 40)], { color: '#7a4422', rough: 0.1, emissive: '#2a1206', ei: 0.3, cast: false }), a: rnd(i + 50) * 2 * PI, v: 0.4 + 0.6 * rnd(i + 60), h: 0.3 + 0.4 * rnd(i + 70) });
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'onedrop', 'door', 'spill', 'drop2', 'toaster', 'nohave', 'shark', 'gasp', 'floor', 'towel', 'spot', 'bait', 'big', 'splash', 'flood', 'loop'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const DREAM = { spill: 1, toaster: 1, shark: 1 };
const SPL = 1.6;                                              // length of the splash beat
const arc3 = (a, b, u, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sin(sat(u) * PI) * h, lerp(a[2], b[2], u)];
// the splash clock: seconds since Mom's mug left her hand (-1 before, 99 long after)
// how long the mug flies: from the hit (just after 'this') to the end of the 'big' beat, read from the timeline so frames can render in any order
function bigTail() { const bt = globalThis.BT?.timeline?.beats.find(b => b.id === 'big'); if (!bt) return 0.9; const w = bt.words.find(x => x.text.toLowerCase().replace(/[^a-z]/g, '') === 'this'); return Math.max(0.4, bt.end - bt.start - (w ? w.start : 1.3) - 0.15); }
function splashClock(s, c) { const i = I[c.id]; if (i < I.big) return -1; if (i === I.big) { const th = c.w('this'); return c.t >= th + 0.15 ? c.t - th - 0.15 : -1; } return i === I.splash ? bigTail() + c.t : 99; }
export function base(s, c) {
  const i = I[c.id], dream = !!DREAM[c.id];
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(n); if (o) o.visible = false; }
  s.setClock('7:42');
  s.beanMug.visible = s.momMug.visible = s.towel.visible = false;     // held props show only when a beat calls hold()
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = (5 + 0.6 * sin(c.T * 3.1)) * (dream ? 0.6 : 1);
  if (i >= I.door) { const on = i > I.door || c.t >= 0.3 ? 1 : 0; s.setLights(on); s.setDoor(on); }
  if (i < I.door || dream) s.mom.hide();
  // grade: Dottie's version is warmer, more saturated, with a heavy vignette
  const g = s.grade.uniforms; g.saturation.value = dream ? 1.4 : s.grade0.sat; g.warmth.value = dream ? 0.1 : s.grade0.warm; g.vignette.value = dream ? 0.8 : s.grade0.vig;
  // the drop: always there in the real room (until Mom's splash covers it)
  s.drop.visible = !dream; s.dropGlint.material.emissiveIntensity = dream ? 0 : 0.7 + 0.3 * sin(c.T * 4); s.dropLight.intensity = dream ? 0 : 0.12;
  if (i >= I.spot && !dream) { const wipe = i === I.spot ? smooth(seg(c.t, 0.3, 0.9)) : 1; s.drop.scale.set(1 - 0.85 * wipe, 0.2, 1 - 0.85 * wipe); }
  // Dottie's flood
  const lvl = c.id === 'spill' ? lerp(0.0, H, smooth(seg(c.t, c.w('coming') - 1.2, c.dur))) : H;
  s.flood.visible = dream && lvl > 0.005; s.flood.position.y = lvl + 0.012 * sin(c.T * 2.2);
  s.ripples.forEach((m, k) => { m.visible = false; const r = ((c.T * 0.5 + k / 3) % 1); m.scale.set(0.2 + 1.4 * r, 1, 0.2 + 1.4 * r); m.position.set(c.id === 'shark' ? -0.1 : 0.4, lvl + 0.013 + 0.012 * sin(c.T * 2.2), c.id === 'shark' ? -0.6 : -0.6); m.material.opacity = 1; });
  s.dreamMug.visible = false; s.stream.visible = false;
  s.toaster.visible = dream && i >= I.toaster; s.fireLight.intensity = 0;
  s.shark.visible = false; for (const p of s.sharkSplash) p.m.visible = false;
  if (s.toaster.visible) {
    const ig = c.id === 'toaster' ? smooth(seg(c.t, c.w('fire') - 0.15, c.w('fire') + 0.1)) : 1;
    s.toaster.position.set(TOAST[0] + 0.05 * sin(c.T * 0.9), lvl - 0.05 + 0.015 * sin(c.T * 2.4), TOAST[1]); s.toaster.rotation.set(0.06 * sin(c.T * 1.7), 0.5 + 0.2 * sin(c.T * 0.6), 0.05 * cos(c.T * 2.1));
    for (const { m, ph } of s.flames) { const f = 0.75 + 0.35 * sin(c.T * 17 + ph) + 0.15 * sin(c.T * 29 + ph * 2); m.visible = ig > 0.05; m.scale.set(ig * (0.8 + 0.2 * f), ig * f * 1.2, ig * (0.8 + 0.2 * f)); m.material.emissiveIntensity = 0.9 + 0.4 * f; }
    s.fireLight.intensity = ig * (0.8 + 0.25 * sin(c.T * 23));
    const pop = c.id === 'toaster' ? easeOut(seg(c.t, c.w('fire') - 0.2, c.w('fire') + 0.15)) : 1; s.toast.forEach((m, k) => m.position.y = 0.16 + 0.07 * pop + 0.01 * sin(c.T * 9 + k));
  }
  // presents float in the flood
  s.gifts.forEach((gp, k) => { if (dream && lvl > 0.12) { gp.position.set([-1.1, 0.95, -0.15][k] + 0.04 * sin(c.T * 0.8 + k), lvl + [0.07, 0.06, 0.04][k] + 0.02 * sin(c.T * 2 + k), [-1.4, -1.25, -1.45][k]); gp.rotation.set(0.12 * sin(c.T * 1.3 + k), 0.4 * k + 0.2 * sin(c.T * 0.5), 0.1 * cos(c.T * 1.6 + k)); } });
  // Mom's mug: held until Dottie's arm hits it, then it flies and splashes
  const tau = splashClock(s, c);
  s.flyMug.visible = false; s.puddle.visible = false; for (const p of s.splashDrops) p.m.visible = false;
  if (tau >= 0) {
    const FLY = bigTail(), from = [MM[0] + 0.32, 0.95, MM[1] + 0.05], to = [SPLAT[0], 0.03, SPLAT[1]];
    if (tau < FLY) { const u = tau / FLY; s.flyMug.visible = true; s.flyMug.position.set(...arc3(from, to, easeIn(u), 0.25)); s.flyMug.rotation.set(u * 5, 0.4, u * 7); }
    else { s.flyMug.visible = true; s.flyMug.position.set(to[0] + 0.12, 0.045, to[2] + 0.05); s.flyMug.rotation.set(0, 0.7, PI / 2); }
    const sp = easeOut(seg(tau, FLY, FLY + 0.7)); s.puddle.visible = tau >= FLY; s.puddle.scale.set(0.05 + 1.0 * sp, 1, 0.05 + 0.85 * sp);
    if (tau >= FLY && tau < FLY + 0.9) for (const p of s.splashDrops) { const u = (tau - FLY) / 0.9, r = p.v * 0.55 * easeOut(u); p.m.visible = true; p.m.position.set(SPLAT[0] + sin(p.a) * r, Math.max(0.01, p.h * sin(sat(u * 1.2) * PI) * (1 - u * 0.3)), SPLAT[1] + cos(p.a) * r * 0.8); }
  }
}
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
// hold a mug upright in a hand whose arm is raised `a` degrees forward; k = 1 / character scale
function holdMug(ch, m, a, k, side = 'R', tip = 0) { ch.hold('mug' + m.id, m, true, side); m.position.set(0, -0.42, 0.04); m.rotation.set(rad(a) + tip, 0, 0); m.scale.setScalar(k); return ch; }
function holdTowel(ch, s, a, k = 1) { ch.hold('towel', s.towel, true, 'R'); s.towel.position.set(0, -0.42, 0.05); s.towel.rotation.set(rad(a) + PI / 2, 0, 0); s.towel.scale.setScalar(k); return ch; }
// Mom standing next to Dottie with her mug
const momMug = (s, p = MM, f = FM, pose = {}, held = true) => { const m = momAt(s, p, f).pose({ armL: [-8, 30, 0], armR: [44, 8, 0], ...pose }); if (held) holdMug(m, s.momMug, (pose.armR ?? [44])[0], 1 / 1.65); return m; };
const beanMug = (s, a = 40, pose = {}) => holdMug(s.bean, s.beanMug, a, 1, 'R').pose({ armR: [a, 10, 0], ...pose });

export const beats = [
  // 1 ─ HOOK: Dottie points at Bean and screams; the "flood" is one drop
  { id: 'hook', line: 'L01', music: 'play', cutAt: ['w:flooded-0.05', 'w:room'],
    shots: [{ ...dotCam, yaw: -12, dist: 0.8 }, dropCam, twoCam],
    sfx: [{ at: 0.02, name: 'whoosh', gain: 0.4 }, { at: 'w:bean', name: 'pop', gain: 0.5 }, { at: 'w:flooded', name: 'plink', gain: 0.8 }],
    act(s, c) {
      const b = c.w('bean'), pt = backOut(seg(c.t, b - 0.2, b)), hop = Math.abs(sin(c.t * 10)) * 0.03 * (c.t < b ? 1 : 0);
      s.dottie.at(DL[0], DL[1], FD + 6 * pt, hop).pose({ armL: [lerp(150, 20, pt), 30, 0], armR: [lerp(150, 86, pt), lerp(30, 4, pt), 0], head: [10, 0, 0], torso: [-4 + 8 * pt, 0, 0] })
        .expr({ eyes: 'wide', brows: 'raised', mouth: 'scream', look: [0.5, 0] });
      beanMug(s, 40, { armL: [30, 30, 0], head: [-10, yawTo(BR, FB, DL) * 0.6, 0] }).at(BR[0], BR[1], FB)
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true, look: [-0.5, 0] });
    } },
  // 2 ─ "It was ONE drop!"
  { id: 'onedrop', line: 'L02', cutAt: ['w:drop-0.05'],
    shots: [beanCam, { ...dropCam, pos: [DROP[0] + 0.08, 0.12, DROP[1] + 0.3], fov: 36 }],
    sfx: [{ at: 'w:one', name: 'ding', gain: 0.5 }, { at: 'w:drop', name: 'plink', gain: 0.7 }],
    act(s, c) {
      const o = c.w('one'), pt = backOut(seg(c.t, o - 0.15, o + 0.05));
      beanMug(s, 40, { armL: [lerp(30, 70, pt), lerp(30, 10, pt), 0], head: [lerp(0, -18, pt), yawTo(BR, FB, DL) * (1 - pt), 0], torso: [6 * pt, 0, 0] }).at(BR[0], BR[1], FB, 0.04 * sin(sat(pt) * PI))
        .expr({ eyes: 'angry', brows: 'worried', mouth: 'scream', look: [0, 0.4 * pt] });
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [20, 30, 0], armR: [86, 4, 0], head: [10, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'smirk', look: [0.5, 0] });
    } },
  // 3 ─ the door: Mom with her own mug: "FLOODED?!"
  { id: 'door', line: 'L03', music: 'stop', pad: [0.5, 0.2], focus: 'mom',
    shots: [{ on: 'mom', dist: 1.2, yaw: -14, pitch: -10, fov: 44, up: 0.02, anchor: 0.6 }],
    sfx: [{ at: 0.28, name: 'click', gain: 0.8 }, { at: 0.3, name: 'creak', gain: 0.5 }, { at: 'w:flooded', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const f = c.w('flooded'), gasp = smooth(seg(c.t, f - 0.1, f + 0.15));
      const m = momAt(s, M1, 110).pose({ armL: [lerp(-8, 120, gasp), 30, 0], armR: [44, 8, 0], head: [-10, 0, 0], torso: [lerp(6, -6, gasp), 0, 0] });
      holdMug(m, s.momMug, 44, 1 / 1.65);
      m.expr(gasp > 0.5 ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.3, 0.3] } : { eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.3, 0.3] });
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [20, 30, 0], armR: [20, 30, 0] });
      beanMug(s, 40).at(BR[0], BR[1], FB);
    } },
  // 4 ─ DOTTIE'S VERSION: "He spilled his hot chocolate… and it just kept COMING!"  (evil Bean, endless stream, the room fills up)
  { id: 'spill', line: 'L04', music: 'twist', cutAt: ['w:and'],
    shots: [{ on: 'bean', dist: 0.95, yaw: 12, pitch: 8, fov: 46, shake: 0.2 }, dreamWide],
    sfx: [{ at: 0.0, name: 'shimmer', gain: 0.8 }, { at: 'w:spilled', name: 'slurp', gain: 0.6 }, { at: 'w:and', name: 'gurgle', gain: 0.9 }, { at: 'w:coming', name: 'rumble', gain: 0.7 }],
    act(s, c) {
      const sp = c.w('spilled'), tip = smooth(seg(c.t, sp - 0.1, sp + 0.3)), lvl = lerp(0.0, H, smooth(seg(c.t, c.w('coming') - 1.2, c.dur)));
      const evil = sin(c.t * 9) * 3;
      s.bean.at(BR[0], BR[1], FB - 10, 0).pose({ armR: [70, 10, 0], armL: [20, 40, 0], head: [-6, 0, evil], torso: [-4, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'grin', look: [-0.2, 0.3] });
      // the mug, tipped, pouring from Bean's raised hand (placed in the world just in front of his fist)
      const fy = rad(FB - 10), hx = BR[0] + sin(fy) * 0.33 + cos(fy) * -0.1, hz = BR[1] + cos(fy) * 0.33 - sin(fy) * -0.1, hy = 0.62;
      s.dreamMug.visible = true; s.dreamMug.position.set(hx, hy, hz); s.dreamMug.rotation.set(0, fy, -lerp(0, 2.0, tip));
      if (tip > 0.6) { const L = 0.13, lx = hx + L * 0.91 * cos(fy), lz = hz - L * 0.91 * sin(fy), top = hy - L * 0.42, len = Math.max(0.05, top - lvl); s.stream.visible = true; s.stream.position.set(lx, top - len / 2, lz); s.stream.scale.set(1 + 0.08 * sin(c.T * 30), len, 1); }
      s.dottie.at(DL[0], DL[1], FD + 10).pose({ armL: [150, 30, 0], armR: [150, 30, 0], head: [8, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0.5, 0] });
    } },
  // 5 ─ back in the real room: "ONE. DROP."
  { id: 'drop2', line: 'L05', music: 'stop', cutAt: ['w:drop-0.05'],
    shots: [{ ...beanCam, dist: 0.72, yaw: 14 }, { ...dropCam, pos: [DROP[0] - 0.02, 0.1, DROP[1] + 0.24], fov: 34, dolly: [0, 0, -0.04] }],
    sfx: [{ at: 'w:one', name: 'tick', gain: 0.6 }, { at: 'w:drop', name: 'plink', gain: 0.8 }],
    act(s, c) {
      beanMug(s, 40, { armL: [-8, 30, 0], head: [0, -yawTo(BR, FB, [0, 2]) * 0.4, 0] }).at(BR[0], BR[1], FB).expr({ eyes: 'half', brows: 'flat', mouth: 'flat', look: [0.6, 0] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [6, -10, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      momMug(s, MM, FM, { head: [-12, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.3, 0.4] });
    } },
  // 6 ─ DOTTIE'S VERSION: "Then the toaster caught on FIRE!"
  { id: 'toaster', line: 'L06', music: 'twist', cutAt: ['w:fire-0.1'],
    shots: [{ ...dreamWide, pos: [0.25, 1.05, 1.2], look: [0.0, 0.45, -0.6] }, toastCU],
    sfx: [{ at: 0.0, name: 'shimmer', gain: 0.6 }, { at: 'w:toaster', name: 'boing', gain: 0.5 }, { at: 'w:fire', name: 'boom', gain: 0.8 }, { at: 'w:fire', name: 'whoosh', gain: 0.8 }],
    act(s, c) {
      const f = c.w('fire'), jump = smooth(seg(c.t, f - 0.05, f + 0.2));
      s.bean.at(BR[0], BR[1], FB - 10, 0.05 * jump).pose({ armL: [lerp(20, 160, jump), 30, 0], armR: [lerp(20, 160, jump), 30, 0], head: [-10, 0, 0] }).expr({ eyes: jump > 0.5 ? 'shock' : 'half', brows: jump > 0.5 ? 'worried' : 'angry', mouth: jump > 0.5 ? 'scream' : 'grin', look: [-0.2, 0.4] });
      s.dottie.at(DL[0], DL[1], FD + 10, 0.05 * jump).pose({ armL: [150, 30, 0], armR: [150, 30, 0], head: [10, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0.3, 0.3] });
    } },
  // 7 ─ real: "We don't even HAVE a toaster!"
  { id: 'nohave', line: 'L07', music: 'stop',
    shots: [{ ...beanCam, yaw: -6, dist: 0.8 }, threeCam],
    sfx: [{ at: 'w:have', name: 'thud', gain: 0.6 }],
    act(s, c) {
      const hv = c.w('have'), pt = backOut(seg(c.t, hv - 0.2, hv)), hop = Math.abs(sin((c.t - hv) * 11)) * 0.04 * (c.t > hv && c.t < hv + 0.5 ? 1 : 0);
      beanMug(s, 40, { armL: [lerp(20, 110, pt), lerp(30, 40, pt), 0], head: [8, yawTo(BR, FB, MM) * 0.6, 0], torso: [6 * pt, 0, 0] }).at(BR[0], BR[1], FB, hop).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.5, -0.2] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [10, yawTo(DL, FD, MM) * 0.7, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, 0] });
      momMug(s, MM, FM, { head: [-12, yawTo(MM, FM, BR) * 0.5, 0] }).expr({ eyes: 'open', brows: 'skeptic', mouth: 'flat', look: [0.3, 0.4] });
    } },
  // 8 ─ DOTTIE'S VERSION: "And then… a SHARK came out of the hot chocolate!"  (fin circles, then the shark leaps; Dottie the hero)
  { id: 'shark', line: 'L08', music: 'twist', cutAt: ['w:shark-0.05'],
    shots: [dreamWide, sharkCam],
    sfx: [{ at: 0.0, name: 'shimmer', gain: 0.6 }, { at: 'w:then', name: 'slide', gain: 0.5 }, { at: 'w:shark', name: 'boom', gain: 0.8 }, { at: 'w:shark', name: 'squish', gain: 0.7 }, { at: 'w:came', name: 'chomp', gain: 0.9 }, { at: 'w:chocolate', name: 'chomp', gain: 0.7 }],
    act(s, c) {
      const sk = c.w('shark'), leap = seg(c.t, sk - 0.1, sk + 1.5), brave = smooth(seg(c.t, sk + 0.2, sk + 0.5));
      s.shark.visible = true; s.shark.scale.setScalar(1.6);
      if (c.t < sk - 0.1) {      // only the fin, circling between the kids
        const a = c.t * 2.6; s.shark.position.set(0.0 + sin(a) * 0.55, H - 0.2, -0.75 + cos(a) * 0.35); s.shark.rotation.set(0, a + PI, 0);
      } else {                   // the leap: out of the flood toward the camera, jaws open, back under
        const p = arc3([0.45, H - 0.3, -1.25], [-0.3, H - 0.35, -0.65], leap, 0.75); s.shark.position.set(...p); s.shark.rotation.set(0, -PI / 2 - 0.9, lerp(0.7, -0.8, leap));
        for (const sp of s.sharkSplash) for (const [t0, P] of [[0, [0.45, -1.25]], [0.92, [-0.3, -0.65]]]) { const u = (leap - t0) / 0.25; if (u >= 0 && u < 1) { sp.m.visible = true; sp.m.position.set(P[0] + sin(sp.a) * sp.v * 0.4 * u, H + sp.h * sin(u * PI), P[1] + cos(sp.a) * sp.v * 0.3 * u); } }
      }
      s.dottie.at(DL[0], DL[1], FD + 20 * brave).pose({ armL: [lerp(150, 100, brave), lerp(30, 10, brave), 0], armR: [lerp(150, 160, brave), lerp(30, 0, brave), 0], head: [lerp(10, -6, brave), 0, 0], torso: [-6 * brave, 0, 0] })
        .expr(brave > 0.5 ? { eyes: 'angry', brows: 'angry', mouth: 'grin', look: [0.3, -0.2] } : { eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0.4, 0.3] });
      s.bean.at(BR[0], BR[1], FB - 10).pose({ armL: [150, 30, 0], armR: [150, 30, 0], head: [8, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [-0.3, 0.3] });
    } },
  // 9 ─ real: Mom gasps: "A SHARK?!"
  { id: 'gasp', line: 'L09', music: 'stop',
    shots: [momCam],
    sfx: [{ at: 'w:shark', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const sh = c.w('shark'), g = smooth(seg(c.t, 0.05, 0.3));
      momMug(s, MM, FM, { armL: [lerp(-8, 125, g), lerp(30, 24, g), 0], head: [-10 + 8 * g, yawTo(MM, FM, DL) * 0.4, 0], torso: [-6 * g, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.2, 0.4] });
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [100, 10, 0], armR: [160, 0, 0], head: [12, yawTo(DL, FD - 10, MM) * 0.6, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', look: [-0.5, -0.3] });
      beanMug(s, 40).at(BR[0], BR[1], FB);
    } },
  // 10 ─ "Mom! LOOK at the floor!"
  { id: 'floor', line: 'L10', cutAt: ['w:look'],
    shots: [beanCam, { ...dropCam, pos: [DROP[0] - 0.3, 0.32, DROP[1] + 0.55], look: [DROP[0], 0.06, DROP[1]], fov: 46 }],
    sfx: [{ at: 'w:mom', name: 'pop', gain: 0.5 }, { at: 'w:floor', name: 'ding', gain: 0.6 }],
    act(s, c) {
      const lk = c.w('look'), pt = backOut(seg(c.t, lk - 0.15, lk + 0.05));
      beanMug(s, 40, { armL: [lerp(30, 40, pt), lerp(30, 6, pt), 0], head: [lerp(10, -10, pt), yawTo(BR, FB, MM) * (1 - 0.5 * pt), 0], torso: [8 * pt, 0, 0] }).at(BR[0], BR[1], FB - 12 * pt)
        .expr({ eyes: 'angry', brows: 'worried', mouth: 'scream', look: [-0.5, 0.2] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [8, yawTo(DL, FD, MM) * 0.6, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.5, 0] });
      momMug(s, MM, FM, { head: [-14, 0, 0] }).expr({ eyes: 'open', brows: 'skeptic', mouth: 'flat', look: [0.3, 0.6] });
    } },
  // 11 ─ "Bean. Paper towel. NOW."  (wrong kid punished)
  { id: 'towel', line: 'L11', cutAt: ['w:paper-0.1', 'w:now-0.1'],
    shots: [momCam, { ...beanCam, dist: 0.72, yaw: 30 }, { ...momCam, dist: 0.95, yaw: -45 }],
    sfx: [{ at: 'w:bean', name: 'thud', gain: 0.5 }, { at: 'w:now', name: 'sting', gain: 0.4 }, { at: 'w:towel', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const pp = c.w('paper'), pt = backOut(seg(c.t, 0, 0.25)), sad = smooth(seg(c.t, pp, pp + 0.4)), has = c.t > c.w('now') - 0.1;
      momMug(s, MM, FM, { armL: [lerp(-8, 80, pt), lerp(30, 10, pt), 0], head: [-14, yawTo(MM, FM, BR) * 0.4, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.3, 0.5] });
      const b = s.bean.at(BR[0], BR[1], FB).pose({ armL: [lerp(30, 8, sad), 10, 0], armR: [has ? 60 : 8, 10, 0], head: [lerp(6, -14, sad), yawTo(BR, FB, MM) * (1 - sad), 0], torso: [6 * sad, 0, 0] })
        .expr(sad > 0.5 ? { eyes: 'sad', brows: 'sad', mouth: 'wobble', look: [0, 0.5] } : { eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.5, -0.2] });
      if (has) holdTowel(b, s, 60);
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [4, 0, -6] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smirk', blush: 0.4 });
    } },
  // 12 ─ Bean wipes the one drop; Dottie behind Mom: "Missed a spot."
  { id: 'spot', line: 'L12', pad: [0.35, 0.2], cutAt: [0.6],
    shots: [{ pos: [0.78, 0.42, 0.02], look: [0.08, 0.3, -0.56], fov: 50, focus: 'bean', dolly: [-0.04, 0, -0.03] }, { ...dotCam, dist: 0.66, yaw: -14, pitch: 2 }],
    sfx: [{ at: 0.1, name: 'squeak', gain: 0.5 }, { at: 0.25, name: 'squeak', gain: 0.4 }, { at: 'w:spot', name: 'plink', gain: 0.4 }],
    act(s, c) {
      const sc = sin(c.t * 16);
      const b = s.bean.at(DROP[0] - 0.16, DROP[1] - 0.05, 70).pose({ armR: [72 + sc * 6, 6 + sc * 10, 0], armL: [40, 20, 0], head: [-26, 0, 0], torso: [40, 0, 0], squash: 0.88 }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', look: [0, 0.6] });
      holdTowel(b, s, 72 + sc * 6);
      s.dottie.at(DL[0], DL[1], FD + 10).pose({ armL: [-8, 30, 0], armR: [80, 40, 0], head: [6, 0, -8], torso: [0, 0, 4] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', blush: 0.4, look: [0.5, 0.3] });
      momMug(s, MM, FM, { head: [-16, yawTo(MM, FM, DROP) * 0.5, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'frown', look: [0.3, 0.6] });
    } },
  // 13 ─ the bait: "Wow, Dottie. And who saved everyone from the SHARK?"  (no music)
  { id: 'bait', line: 'L13', music: 'stop', cutAt: ['w:and', 'w:saved'],
    shots: [{ ...momCam, yaw: -50, dist: 1.05 }, { ...dotCam, yaw: -24, dist: 0.8 }, { ...momCam, yaw: -45, dist: 0.85 }],
    sfx: [{ at: 'w:wow', name: 'tick', gain: 0.4 }, { at: 'w:who', name: 'tick', gain: 0.5 }, { at: 'w:shark', name: 'ding', gain: 0.4 }],
    act(s, c) {
      const sip = smooth(seg(c.t, 0.05, 0.4)) * (1 - smooth(seg(c.t, 0.9, 1.2))), sh = c.w('shark'), proud = smooth(seg(c.t, sh, sh + 0.3));
      momMug(s, MM, FM, { armR: [lerp(44, 120, sip), lerp(8, 30, sip), 0], head: [-12, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.4, 0.4] });
      s.dottie.at(DL[0], DL[1], lerp(FD, FD - 30, proud)).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [10, yawTo(DL, FD - 30, MM) * proud * 0.7, 0], lift: 0.03 * proud }).expr(proud > 0.5 ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5, look: [-0.4, -0.3] } : { eyes: 'open', brows: 'raised', mouth: 'o', look: [-0.5, -0.2] });
      const b = s.bean.at(DROP[0] - 0.16, DROP[1] - 0.05, 70 - 40 * smooth(seg(c.t, 1.0, 1.5))).pose({ armR: [60, 6, 0], armL: [30, 20, 0], head: [-6, 0, 0], torso: [20, 0, 0] }).expr({ eyes: 'half', brows: 'flat', mouth: 'flat', look: [-0.4, 0] });
      holdTowel(b, s, 60);
    } },
  // 14 ─ "ME! It was THIS big!"  — her arms swing wide and knock Mom's mug out of her hand
  { id: 'big', line: 'L14', music: 'play', cutAt: ['w:this-0.1'],
    shots: [{ ...dotCam, yaw: -6, dist: 0.85 }, { pos: [0.35, 1.0, 0.95], look: [-0.62, 0.6, -0.6], fov: 60, focus: 'dottie' }],
    sfx: [{ at: 'w:me', name: 'boing', gain: 0.6 }, { at: 'w:this', name: 'whoosh', gain: 0.9 }, { at: 'w:big', name: 'clink', gain: 0.8 }],
    act(s, c) {
      const me = c.w('me'), th = c.w('this'), up = backOut(seg(c.t, me - 0.05, me + 0.15)), wide = easeOut(seg(c.t, th - 0.1, th + 0.15)), hit = c.t >= th + 0.15;
      const hop = Math.abs(sin((c.t - me) * 10)) * 0.04 * (c.t < th ? 1 : 0);
      s.dottie.at(DL[0], DL[1], FD - 30 + 20 * wide, hop).pose({ armL: [lerp(lerp(-8, 170, up), 90, wide), lerp(30, 95, wide), 0], armR: [lerp(lerp(-8, 170, up), 90, wide), lerp(30, 95, wide), 0], head: [6, 0, 0], torso: [-4, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
      const jolt = hit ? Math.exp(-(c.t - th - 0.15) * 6) : 0;
      momMug(s, MM, FM, { armR: [44 + 40 * jolt, 8, 0], head: [-12, yawTo(MM, FM, DL) * 0.8, 0], torso: [-8 * jolt, 0, 0] }, !hit).expr(hit ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.3, 0.6] } : { eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.4, 0.4] });
      const b = s.bean.at(BR[0] - 0.05, BR[1], FB).pose({ armR: [30, 10, 0], armL: [8, 10, 0], head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'flat', look: [-0.5, 0] });
      holdTowel(b, s, 30);
    } },
  // 15 ─ the mug lands: SPLASH. (music stops; everyone frozen)
  { id: 'splash', dur: SPL, music: 'stop', cutAt: [0.75],
    shots: [{ pos: [SPLAT[0] + 0.35, 0.3, SPLAT[1] + 0.75], look: [SPLAT[0], 0.08, SPLAT[1]], fov: 50, focus: [SPLAT[0], 0.05, SPLAT[1]], dolly: [0, 0.02, 0.05] }, { ...twoCam, pos: [-0.3, 1.25, 1.5], look: [-0.45, 0.45, -0.6], fov: 58, focus: 'dottie' }],
    sfx: [{ at: 0.0, name: 'crash', gain: 0.6 }, { at: 0.02, name: 'squish', gain: 1.0 }, { at: 0.1, name: 'gurgle', gain: 0.8 }, { at: 1.0, name: 'cricket', gain: 0.5 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [90, 95, 0], armR: [90, 95, 0], head: [-14, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.2, 0.6] });
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [60, 8, 0], head: [-22, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.2, 0.7] });
      const b = s.bean.at(BR[0] - 0.05, BR[1], FB).pose({ armR: [30, 10, 0], armL: [8, 10, 0], head: [-14, yawTo(BR, FB, SPLAT) * 0.7, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.4, 0.5] });
      holdTowel(b, s, 30);
    } },
  // 16 ─ Bean, deadpan: "…NOW it's a flood."
  { id: 'flood', line: 'L15', pad: [0.15, 0.25],
    shots: [{ ...beanCam, dist: 0.7, yaw: 4 }],
    sfx: [{ at: 'w:flood', name: 'ding', gain: 0.3 }],
    act(s, c) {
      const b = s.bean.at(BR[0] - 0.05, BR[1], FB + 10).pose({ armR: [30, 10, 0], armL: [8, 10, 0], head: [0, 0, 0] }).expr({ eyes: 'half', brows: 'flat', mouth: 'flat', look: [0, 0] });
      holdTowel(b, s, 30);
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [20, 40, 0], armR: [20, 40, 0], head: [-10, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.2, 0.6] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.3] });
    } },
  // 17 ─ the loop: Dottie points at Bean again: "MOOOM!"  -> cut to frame 1
  { id: 'loop', line: 'L16', music: 'finale', pad: [0.05, 0.0],
    shots: [{ ...dotCam, yaw: -12, dist: 0.8 }],
    sfx: [{ at: 0.05, name: 'pop', gain: 0.5 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.2));
      s.dottie.at(DL[0], DL[1], FD + 6 * pt).pose({ armL: [20, 30, 0], armR: [lerp(20, 86, pt), lerp(30, 4, pt), 0], head: [10, 0, 0], torso: [4 * pt, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'scream', look: [0.5, 0] });
      const b = s.bean.at(BR[0] - 0.05, BR[1], FB).pose({ armR: [30, 10, 0], armL: [40, 50, 0], head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o', look: [-0.5, 0] });
      holdTowel(b, s, 30);
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.3] });
    } },
];
