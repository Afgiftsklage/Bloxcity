// EP09 — "When your sister blames the broken ornament on you"  (EP01 recipe: toy characters, the cozy room at night, ~46 s, Mom walks in)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s), w('word', nth) -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
// Everything new is code-built in setup(): Mom's big red ornament (it swings, falls, bounces off a branch and breaks into pieces),
// three pillows (held / flying / on the floor), feathers, and a tree that can shake and tip. The table is hidden to clear the floor.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const TREE = [-0.25, -1.9];
const HOOK = [-0.105, 0.985, -1.65];                                 // where Mom's ornament hangs (front right of the tree)
const ORN = [HOOK[0], HOOK[1] - 0.13, HOOK[2]];                      // centre of the ball while it hangs
const BONK = [-0.07, 0.56, -1.56], LAND = [0.0, 0.09, -0.35];        // it bounces off a low branch, then breaks on the floor
const PHIT = [-0.2, 1.0, -1.52], PFLOOR = [-0.62, 0.075, -1.18];     // the thrown pillow: where it hits the tree / where it ends up
const D0 = [0.08, 0.5], B0 = [-0.5, -0.75];                         // the pillow fight: Dottie throws from the middle of the room, Bean stands in front of the tree
const DS = [0.4, -0.8], BS = [-0.42, -0.85];                         // after the crash: either side of the pieces, the tree behind them
const M1 = [-1.5, 1.05], M2 = [-1.2, -0.3], M3 = [-0.5, -1.05];     // Mom: doorway / next to Bean / in front of the tree (with the pillow)
const BD = [-1.0, 0.45];                                             // Bean on his way out
const DE = [0.72, -0.5];                                            // Dottie backing away at the end
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const FBD = faceTo(B0, D0), FDB = faceTo(D0, B0);
const FD = -38, FB = 34;                                             // after the crash both kids stand half turned to each other, open to the room
const FM2 = 72, FM3 = 18;

// ---- shared camera setups
const beanTree = { on: 'bean', dist: 0.92, yaw: -FBD - 4, pitch: 0, fov: 46, side: 0.1 };                          // Bean with the tree and the ornament behind him
const dottieWind = { on: 'dottie', dist: 1.0, yaw: 26, pitch: -5, fov: 48, up: 0.02 };
const ornCU = { pos: [0.1, 0.95, -0.78], look: [ORN[0], ORN[1] + 0.01, ORN[2]], fov: 31, focus: ORN, dolly: [0, 0, -0.07] };
const overCam = { pos: [-0.72, 1.4, 1.5], look: [-0.3, 0.7, -1.4], fov: 46, focus: [-0.3, 0.8, -1.2], dolly: [0, 0, -0.1] };
const floorCam = { pos: [-0.72, 0.17, 0.34], look: [0.05, 0.1, -0.42], fov: 46, focus: LAND, dolly: [0, 0, 0] };
const shardCam = { pos: [0.02, 0.8, 0.3], look: [0.0, 0.0, -0.42], fov: 48, focus: LAND, dolly: [0, -0.06, -0.03] };
const twoCam = { pos: [-0.01, 1.02, 1.62], look: [-0.01, 0.6, -0.85], fov: 57, focus: 'bean' };                   // both kids, the pieces between them, the tree behind
const beanCam = { on: 'bean', dist: 0.86, yaw: -22, pitch: 0, fov: 44 };
const dotCam = { on: 'dottie', dist: 0.86, yaw: 24, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.12, yaw: -24, pitch: -8, fov: 46, up: 0.0 };
const threeCam = { pos: [1.3, 1.25, 1.35], look: [-0.3, 0.78, -0.62], fov: 62, focus: 'mom' };
const momTree = { pos: [-0.1, 0.8, 0.62], look: [-0.46, 1.3, -1.2], fov: 58, focus: 'mom', dolly: [0, 0, -0.05] };

// ---- props built in code (setup runs once)
function gift(s, [w, h, d], col, rib, o = {}) {
  const g = s.prim('group', [], o);
  s.prim('box', [w, h, d], { color: col, rough: 0.55, parent: g });
  s.prim('box', [w * 1.03, h * 1.03, d * 0.17], { color: rib, rough: 0.4, parent: g });
  s.prim('box', [w * 0.17, h * 1.03, d * 1.03], { color: rib, rough: 0.4, parent: g });
  const b = Math.min(w, d) * 0.3;
  for (const sx of [-1, 1]) s.prim('box', [b, b * 0.42, b * 0.55], { color: rib, rough: 0.4, parent: g, pos: [sx * b * 0.5, h / 2 + b * 0.24, 0], rot: [0, 0, sx * 0.55] });
  s.prim('sphere', [b * 0.22], { color: rib, rough: 0.4, parent: g, pos: [0, h / 2 + b * 0.14, 0] });
  return g;
}
const RED = '#d81e2c', GOLD = '#f5c542';
const momLabel = (c, cv) => {                                       // the gold lettering on the ball
  const W = cv.width, H = cv.height; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe9a6'; c.strokeStyle = '#9c6a00'; c.lineWidth = W * 0.012;
  c.font = `bold ${H * 0.3}px "DejaVu Sans", sans-serif`; c.strokeText('BEST', W / 2, H * 0.27); c.fillText('BEST', W / 2, H * 0.27);
  c.font = `bold ${H * 0.44}px "DejaVu Sans", sans-serif`; c.strokeText('MOM', W / 2, H * 0.68); c.fillText('MOM', W / 2, H * 0.68);
};
export function setup(s) {
  // ---- Christmas tree in front of the window (as in EP07/EP08); the whole group can shake and tip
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
      if (Math.hypot(TREE[0] + sin(a) * rr - ORN[0], py - ORN[1], TREE[1] + cos(a) * rr - ORN[2]) < 0.2) continue;        // keep the space around Mom's ornament clear
      if (k % 2 === 0) s.prim('sphere', [0.04], { color: ['#3f7fe0', '#f2b632', '#e04a9a', '#39b36b'][(k / 2 + li) % 4 | 0], rough: 0.25, metal: 0.4, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr] });
      else { const col = cols[(k + li * 2) % cols.length], m = s.prim('sphere', [0.022], { color: col, emissive: col, ei: 3, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr], cast: false }); s.twinkle.push({ m: m.material, ph: k * 1.7 + li * 2.3 }); }
    }
  });
  s.treeGlow = s.addLight('point', { color: '#ffc27a', distance: 4.5, pos: [0.05, 1.15, -1.25] });
  // a second string of coloured bulbs on the front wall (the background of every shot that looks back into the room)
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 });
    const c2 = cols[(k + 3) % cols.length], m2 = s.prim('sphere', [0.035], { color: c2, emissive: c2, ei: 3, pos: [x + 0.15, 1.24 - 0.12 * sin(k / 14 * PI), 2.36], cast: false }); s.twinkle.push({ m: m2.material, ph: k * 1.3 + 2 }); }
  // presents under the tree
  gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-0.98, 0.13, -1.72], rot: [0, 0.3, 0] });
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.96, 0.33, -1.72], rot: [0, -0.3, 0] });
  gift(s, [0.26, 0.22, 0.24], '#ff7fb8', '#ffffff', { pos: [0.2, 0.11, -1.5], rot: [0, -0.25, 0] });
  gift(s, [0.2, 0.16, 0.2], '#3f6fe0', '#e8eef5', { pos: [0.36, 0.08, -1.24], rot: [0, 0.4, 0] });

  // ---- Mom's ornament: a big red glass ball with gold lettering, hanging from a thread (the group's origin is the hook, so it can swing)
  const orn = s.orn = s.prim('group', [], { pos: HOOK });
  s.prim('cyl', [0.003, 0.003, 0.05], { color: GOLD, rough: 0.3, metal: 0.6, parent: orn, pos: [0, -0.02, 0], cast: false });
  const ball = s.ball = s.prim('group', [], { parent: orn, pos: [0, -0.13, 0] });
  s.prim('sphere', [0.09], { color: '#c4121f', rough: 0.16, metal: 0.3, emissive: '#5a0008', ei: 0.25, parent: ball });
  s.prim('cyl', [0.022, 0.026, 0.03], { color: GOLD, rough: 0.25, metal: 0.8, parent: ball, pos: [0, 0.095, 0] });
  const lab = s.label(ball, [''], { w: 0.125, h: 0.085, px: 512, draw: momLabel, emissive: 0.6 }); lab.position.set(0, 0, 0.0915); lab.scale.setScalar(0.82); lab.material.roughness = 0.3;
  s.glint = s.prim('sphere', [0.012], { color: '#ffffff', emissive: '#ffffff', ei: 0, parent: ball, pos: [-0.04, 0.045, 0.075], cast: false });
  s.ornLight = s.addLight('point', { color: '#ff8a8a', distance: 1.4, parent: ball, pos: [0, 0, 0.16] });
  // ---- the pieces
  s.shards = [];
  const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 2 * PI + rnd(i) * 0.6, d = 0.15 + 0.2 * rnd(i + 20), k = 0.45 + 0.9 * rnd(i + 40);
    const m = s.prim('box', [0.06 * k, 0.005, 0.042 * k], { color: RED, rough: 0.08, metal: 0.45, emissive: '#5a0008', ei: 0.3, pos: [LAND[0], 0.02, LAND[2]], cast: false });
    s.shards.push({ m, a, d, k, spin: rnd(i + 60) * 6, h: 0.06 + 0.14 * rnd(i + 80), tilt: 0.1 + 0.5 * rnd(i + 100) });
  }
  // two broken halves of the ball (open shells)
  const Sphere = s.ball.children[0].geometry.constructor;
  s.halves = [0, 1].map(k => { const m = s.prim('sphere', [0.09], { color: RED, rough: 0.08, metal: 0.45, emissive: '#5a0008', ei: 0.3, pos: [LAND[0], 0.05, LAND[2]] });
    m.geometry = new Sphere(0.09, 24, 12, 0, 2 * PI * (k ? 0.8 : 1), PI * (k ? 0.5 : 0.4), PI * (k ? 0.5 : 0.6)); m.material.side = 2;
    const inner = s.prim('sphere', [0.086], { color: '#f4ede4', rough: 0.2, metal: 0.6, parent: m, cast: false }); inner.geometry = new Sphere(0.086, 24, 12, 0, 2 * PI * (k ? 0.8 : 1), PI * (k ? 0.5 : 0.4), PI * (k ? 0.5 : 0.6)); inner.material.side = 2; return m; });
  // the piece with the lettering on it, split down the middle
  s.pieces = [-1, 1].map(sx => {
    const g = s.prim('group', [], { pos: [LAND[0], 0.02, LAND[2]] });
    s.prim('box', [0.066, 0.008, 0.09], { color: '#c4121f', rough: 0.16, metal: 0.3, parent: g, cast: false });
    const l = s.label(g, [''], { w: 0.0625, h: 0.085, px: 256, bg: '#c4121f', emissive: 0.5, draw: (c, cv) => { c.translate(sx < 0 ? 0 : -cv.width, 0); momLabel(c, { width: cv.width * 2, height: cv.height }); } });
    l.rotation.x = -PI / 2; l.position.set(0, 0.0045, 0);
    return { g, sx };
  });
  s.cap = s.prim('cyl', [0.022, 0.026, 0.03], { color: GOLD, rough: 0.25, metal: 0.8, pos: [LAND[0], 0.02, LAND[2]] });

  // ---- pillows: one that is held (parented to a hand), one that flies or lies on the floor, Bean's own
  s.pHeld = s.clone('ThrowPillow'); s.scene.remove(s.pHeld);
  s.pMom = s.clone('ThrowPillow'); s.scene.remove(s.pMom);
  s.pFly = s.clone('ThrowPillow');
  s.pBean = s.clone('Pillow'); s.scene.remove(s.pBean);
  s.pBeanFloor = s.clone('Pillow');
  // ---- feathers
  s.feathers = [];
  for (let i = 0; i < 22; i++) s.feathers.push({ m: s.prim('box', [0.05, 0.004, 0.018], { color: '#ffffff', rough: 0.9, emissive: '#ffffff', ei: 0.12, cast: false }), r: [rnd(i + 1), rnd(i + 31), rnd(i + 61), rnd(i + 91)] });
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['hook', 'take', 'fall', 'smash', 'favorite', 'youbroke', 'me', 'ducked', 'door', 'blame', 'lying', 'cry', 'room', 'night', 'wait', 'best', 'oops', 'busted', 'myturn', 'tree'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const FALL = 1.6;                                                   // length of the 'fall' beat; the ornament clock runs through 'fall' and 'smash'
const HIT = 0.24, SLIP = 0.98, BNK = 1.2, SMASH = 1.8;              // pillow hits the tree / the thread slips / bounce off the branch / floor
const arc3 = (a, b, u, h) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sin(sat(u) * PI) * h, lerp(a[2], b[2], u)];
export function base(s, c) {
  const i = I[c.id];
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) s.obj(n).visible = false;
  s.setClock('8:59');
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = (5 + 0.6 * sin(c.T * 3.1)) * (i >= I.wait ? 0.08 : 1);
  for (const m of s.star.children) m.material.emissiveIntensity = i >= I.wait ? 1.3 : 2.6;
  if (i >= I.door) { const on = i > I.door || c.t >= 0.3 ? 1 : 0; s.setLights(on); s.setDoor(on); }
  if (i < I.door) s.mom.hide();
  if (i >= I.night) s.doorSpill.intensity *= 0.12;
  if (i >= I.wait) s.renderer.toneMappingExposure = s.exposure * 0.88;
  // the ornament clock
  const tau = i < I.fall ? -1 : i === I.fall ? c.t : i === I.smash ? FALL + c.t : 99;
  // tree: shakes when the pillow hits it
  const shake = tau >= HIT && tau < 99 ? Math.exp(-(tau - HIT) * 3.2) : 0;
  s.tree.rotation.z = 0.045 * shake * sin((tau - HIT) * 30); s.tree.rotation.x = -0.035 * shake * cos((tau - HIT) * 26);
  // Mom's ornament
  const broken = tau >= SMASH;
  s.orn.visible = !broken; s.glint.material.emissiveIntensity = 0; s.ornLight.intensity = broken ? 0 : 0.05;
  if (!broken) {
    if (tau < SLIP) { const sw = tau >= HIT ? (0.75 * Math.exp(-(tau - HIT) * 0.6)) * sin((tau - HIT) * 17) : 0.03 * sin(c.T * 1.7); s.orn.rotation.x = sw; s.orn.rotation.z = sw * 0.35; }
    else {
      s.orn.rotation.set(0, 0, 0); s.orn.children[0].visible = false;
      const p = tau < BNK ? mix3(ORN, BONK, easeIn(seg(tau, SLIP, BNK)) ** 0.7) : arc3(BONK, LAND, seg(tau, BNK, SMASH), 0.34);
      s.orn.position.set(p[0], p[1] + 0.13, p[2]); s.ball.rotation.set((tau - SLIP) * 9, 0, (tau - SLIP) * 4);
    }
  }
  const p = easeOut(seg(tau, SMASH, SMASH + 0.4)), hop = sin(sat(seg(tau, SMASH, SMASH + 0.4)) * PI);
  for (const sh of s.shards) { sh.m.visible = broken; sh.m.position.set(LAND[0] + sin(sh.a) * sh.d * p, 0.034 + sh.h * hop, LAND[2] + cos(sh.a) * sh.d * p); sh.m.rotation.set(sh.tilt * (0.4 + hop), sh.a + sh.spin * p, 0.5 * hop); }
  s.halves.forEach((m, k) => { const sx = k ? 1 : -1; m.visible = broken; m.position.set(LAND[0] + sx * (0.2 + 0.03 * k) * p, 0.1 + 0.12 * hop, LAND[2] - 0.14 + 0.06 * k); m.rotation.set((k ? 0.75 : 0.5) + 0.4 * hop, sx * 0.5 * p, sx * 0.35); });
  for (const { g, sx } of s.pieces) { g.visible = broken; g.position.set(LAND[0] + sx * 0.05 * p, 0.036 + 0.1 * hop, LAND[2] + 0.04 + sx * 0.012); g.rotation.set(0.12, sx * 0.3 * p, sx * (0.14 + 0.5 * hop)); }
  s.cap.visible = broken; s.cap.position.set(LAND[0] + 0.3 * p, 0.045 + 0.08 * hop, LAND[2] + 0.16 * p); s.cap.rotation.set(PI / 2, 0, p * 9);
  // the thrown pillow lies at the foot of the tree until Mom picks it up
  s.pFly.visible = false;
  if (i >= I.smash && i < I.wait) { s.pFly.visible = true; s.pFly.position.set(...PFLOOR); s.pFly.rotation.set(PI / 2 - 0.12, 0.5, 0); }
  // Bean's own pillow: dropped where he ducked
  s.pBeanFloor.visible = i >= I.favorite; s.pBeanFloor.position.set(-0.98, 0.07, -0.72); s.pBeanFloor.rotation.set(0, 0.6, 0); s.pBeanFloor.scale.setScalar(0.62);
  // feathers: a few in the air during the fight, a burst from the tree when the pillow hits
  for (let k = 0; k < s.feathers.length; k++) {
    const { m, r } = s.feathers[k]; m.visible = false;
    if (k < 9 && i <= I.fall) { const y = 1.55 - ((c.T * (0.16 + 0.1 * r[0]) + r[1] * 1.6) % 1.6);
      m.visible = y > 0.02; m.position.set(-0.75 + 1.1 * r[2] + 0.07 * sin(c.T * 2 + k), y, -0.95 + 1.5 * r[3] + 0.05 * cos(c.T * 1.6 + k)); m.rotation.set(sin(c.T * 3 + k) * 0.6, k, cos(c.T * 2.3 + k) * 0.7); }
    if (k >= 9 && tau >= HIT && i <= I.favorite) { const tt = (i === I.favorite ? FALL + 0.95 + c.t : tau) - HIT, a = r[0] * 2 * PI, out = 0.5 * (1 - Math.exp(-tt * 3)) * (0.4 + r[1]);
      const y = Math.max(0.012, PHIT[1] + 0.25 * r[2] + 0.5 * r[3] * Math.min(tt, 0.25) - 0.42 * Math.max(0, tt - 0.2));
      m.visible = true; m.position.set(PHIT[0] + sin(a) * out, y, PHIT[2] + 0.1 + Math.abs(cos(a)) * out); m.rotation.set(y > 0.02 ? sin(tt * 5 + k) : 0, k, y > 0.02 ? cos(tt * 4 + k) * 0.8 : 0); }
    if (k >= 9 && i > I.favorite && k % 2) { m.visible = true; m.position.set(PHIT[0] + sin(r[0] * 6.3) * 0.5 * (0.4 + r[1]), 0.012, PHIT[2] + 0.1 + Math.abs(cos(r[0] * 6.3)) * 0.5 * (0.4 + r[1])); m.rotation.set(0, k, 0); }
  }
}
// a pillow in two raised hands: a = how far the arms are swung (180 = straight up), k = 1 / character scale
function pillowUp(ch, obj, a, k = 1, out = 10) {
  ch.pose({ armL: [a, out, 0], armR: [a, out, 0] }); ch.hold('pillow' + obj.id, obj, true, 'R');
  obj.position.set(0.15, -0.44, 0); obj.rotation.set(PI / 2, 0, 0); obj.scale.setScalar(k); return ch;
}
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
const walk = (c, k = 1) => { const a = sin(c.T * 11) * 26 * k; return { legL: a, legR: -a }; };
const shield = (ch, s, on = true) => { ch.hold('shield', s.pBean, on, 'L'); s.pBean.position.set(0.0, -0.4, 0.05); s.pBean.rotation.set(0, 0, PI / 2); s.pBean.scale.setScalar(0.5); return ch; };

export const beats = [
  // 1 ─ HOOK: mid pillow fight, the ornament right behind Bean
  { id: 'hook', line: 'L01', music: 'play', cuts: 3,
    shots: [beanTree, dottieWind, ornCU],
    sfx: [{ at: 0.02, name: 'whoosh', gain: 0.5 }, { at: 'w:no', name: 'pop', gain: 0.5 }, { at: 'w:moms', name: 'shimmer', gain: 0.7 }, { at: 'w:ornament', name: 'ding', gain: 0.5 }],
    act(s, c) {
      const no = c.w('no'), nt = c.w('not'), mo = c.w('moms'), wave = sin(c.t * 16), back = smooth(seg(c.t, nt - 0.1, nt + 0.15));
      shield(s.bean.at(B0[0], B0[1], FBD, Math.abs(sin(c.t * 9)) * 0.025 * (1 - back)), s)
        .pose({ armL: [6, 26, 0], armR: [lerp(150 + wave * 14, 150 + wave * 14, back), 34, 0], head: [8, 0, 0], torso: [-4, 0, 0] })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0, -0.1] });
      const up = 172 + 16 * smooth(seg(c.t, no, nt)) + sin(c.t * 7) * 5;
      pillowUp(s.dottie.at(D0[0], D0[1], FDB, Math.abs(sin(c.t * 8)) * 0.03), s.pHeld, up, 1 / 1.12)
        .pose({ head: [-4, 0, 0], torso: [-6 - 6 * smooth(seg(c.t, no, nt)), 0, 0] })
        .expr({ eyes: c.t > nt ? 'half' : 'happy', brows: 'angry', mouth: 'grin', blush: 0.4 });
      const tw = Math.max(0, sin((c.t - mo) * 8)) * (c.t > mo - 0.1 ? 1 : 0);
      s.glint.material.emissiveIntensity = 2.2 * tw; s.glint.scale.setScalar(0.5 + 0.9 * tw); s.ornLight.intensity = 0.05 + 0.12 * tw;
    } },
  // 2 ─ "Take THIS!"
  { id: 'take', line: 'L02', pad: [0.05, 0.1],
    shots: [dottieWind],
    sfx: [{ at: 'w:this', name: 'whoosh', gain: 0.9 }, { at: 'w:take', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const th = c.w('this'), sw = easeIn(seg(c.t, th - 0.12, th + 0.06)), gone = c.t >= th + 0.04, a = lerp(196, 62, sw);
      const d = s.dottie.at(D0[0], D0[1], FDB, 0.05 * sin(sat(sw) * PI));
      if (!gone) pillowUp(d, s.pHeld, a, 1 / 1.12); else d.pose({ armL: [a, 10, 0], armR: [a, 10, 0] });
      d.pose({ head: [lerp(-2, 14, sw), 0, 0], torso: [lerp(-14, 9, sw), 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream' });
      if (gone) { const q = sat((c.t - th - 0.04) / 0.5) * 0.45; s.pFly.visible = true; s.pFly.position.set(...arc3([D0[0] - 0.12, 1.3, D0[1] - 0.5], PHIT, q, 0.12)); s.pFly.rotation.set(PI / 2 + q * 9, 0.2, 0); }
      const duck = smooth(seg(c.t, th - 0.1, th + 0.1));
      shield(s.bean.at(B0[0] - 0.1 * duck, B0[1], FBD), s).pose({ armL: [6 + 140 * duck, 26, 0], armR: [150, 34, 0], head: [8 - 40 * duck, 0, 0], torso: [50 * duck, 0, 0], squash: 1 - 0.22 * duck })
        .expr({ eyes: duck > 0.5 ? 'wince' : 'shock', brows: 'worried', mouth: 'teeth', sweat: true });
    } },
  // 3 ─ the pillow sails over Bean and hits the tree; the ornament swings, slips…
  { id: 'fall', dur: FALL, cuts: 2, focus: [-0.3, 0.8, -1.2],
    shots: [overCam, { ...ornCU, pos: [0.14, 0.9, -0.72], look: [ORN[0], ORN[1] - 0.06, ORN[2]], fov: 36, dolly: [0, -0.05, 0] }],
    sfx: [{ at: HIT, name: 'thud', gain: 0.8 }, { at: HIT + 0.02, name: 'sleigh', gain: 0.8 }, { at: HIT + 0.05, name: 'rattle', gain: 0.5 }, { at: 0.82, name: 'squeak', gain: 0.5 }, { at: SLIP, name: 'slide', gain: 0.6 }, { at: BNK, name: 'boing', gain: 0.7 }],
    act(s, c) {
      const t = c.t, q = lerp(0.45, 1, seg(t, 0, HIT));
      s.pFly.visible = true;
      if (t < HIT) { s.pFly.position.set(...arc3([D0[0] - 0.05, 1.0, D0[1] - 0.3], PHIT, q, 0.12)); s.pFly.rotation.set(PI / 2 + q * 9, 0.2, 0); }
      else { const f = seg(t, HIT, HIT + 0.55); s.pFly.position.set(...arc3(PHIT, PFLOOR, easeIn(f) ** 0.6, 0.1)); s.pFly.rotation.set(PI / 2 + 4 - 4.12 * f, 0.5 * f, 0); }
      const fol = smooth(seg(t, 0, 0.3)), look = smooth(seg(t, HIT, HIT + 0.3));
      s.dottie.at(D0[0], D0[1], FDB).pose({ armL: [lerp(62, 10, fol) + 110 * look, 10 + 20 * look, 0], armR: [lerp(62, 10, fol) + 110 * look, 10 + 20 * look, 0], head: [6, 0, 0], torso: [lerp(9, 0, fol), 0, 0], auto: { blink: false } })
        .expr(look > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'o' } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const turn = smooth(seg(t, HIT + 0.1, HIT + 0.5));
      shield(s.bean.at(B0[0] - 0.1, B0[1], lerp(FBD, FBD + 150, turn)), s, turn < 0.3).pose({ armL: [146 - 100 * turn, 26, 0], armR: [150, 34, 0], head: [-32 + 40 * turn, 0, 0], torso: [50 - 46 * turn, 0, 0], squash: 1 - 0.22 * (1 - turn), auto: { blink: false } })
        .expr({ eyes: turn > 0.5 ? 'shock' : 'wince', brows: 'worried', mouth: turn > 0.5 ? 'o' : 'teeth', sweat: true });
    } },
  // 4 ─ …and breaks.  (the music stops)
  { id: 'smash', dur: 1.0, music: 'stop', focus: LAND,
    shots: [floorCam],
    sfx: [{ at: SMASH - FALL, name: 'crash', gain: 1.0 }, { at: SMASH - FALL, name: 'scratch', gain: 0.5 }, { at: SMASH - FALL + 0.12, name: 'shimmer', gain: 0.7 }, { at: SMASH - FALL + 0.34, name: 'plink', gain: 0.5 }, { at: SMASH - FALL + 0.5, name: 'tick', gain: 0.5 }],
    act(s, c) {
      const mv = smooth(seg(c.t, 0.45, 0.98)), dp = mv < 0.5 ? mix2(D0, [0.7, 0.1], mv * 2) : mix2([0.7, 0.1], DS, mv * 2 - 1);
      s.dottie.at(dp[0], dp[1], lerp(FDB, FD, mv)).pose({ ...walk(c, mv > 0.02 && mv < 0.98 ? 1 : 0), armL: [120, 30, 0], armR: [120, 30, 0], head: [-10, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
      const bm = smooth(seg(c.t, 0.3, 0.9));
      s.bean.at(lerp(B0[0] - 0.1, BS[0], bm), lerp(B0[1], BS[1], bm), lerp(FBD + 150, FB, bm)).pose({ armL: [130, 36, 0], armR: [130, 36, 0], head: [-16, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0, 0.6] });
    } },
  // 5 ─ "That was Mom's FAVORITE!"
  { id: 'favorite', line: 'L03', cuts: 2,
    shots: [beanCam, shardCam],
    sfx: [{ at: 'w:favorite', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const fv = c.w('favorite'), dn = smooth(seg(c.t, fv - 0.1, fv + 0.2));
      s.bean.at(BS[0], BS[1], FB).pose({ armL: [150 - 20 * dn, 40, 0], armR: [150 - 20 * dn, 40, 0], head: [-6 - 10 * dn, yawTo(BS, FB, LAND) * 0.5, 0], torso: [6, 0, tremble(c, 0.5)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0.3, 0.5] });
      s.dottie.at(DS[0], DS[1], FD).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [-14, yawTo(DS, FD, LAND) * 0.6, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'flat', look: [-0.3, 0.6] });
    } },
  // 6 ─ "Wow, Bean. You broke it."
  { id: 'youbroke', line: 'L04', music: 'blame', cuts: 2,
    shots: [dotCam, twoCam],
    sfx: [{ at: 'w:you', name: 'pop', gain: 0.6 }, { at: 'w:it', name: 'ding', gain: 0.3 }],
    act(s, c) {
      const y = c.w('you'), pt = backOut(seg(c.t, y - 0.15, y + 0.05)), sh = sin(c.t * 7) * 9 * (1 - pt);
      s.dottie.at(DS[0], DS[1], FD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 82, pt), lerp(30, 4, pt), 0], head: [2, yawTo(DS, FD, BS) * pt + sh, -5 * pt], torso: [4 * pt, 0, 0] })
        .expr({ eyes: 'half', brows: pt > 0.5 ? 'angry' : 'raised', mouth: 'smirk', look: [-0.5 * pt, 0] });
      s.bean.at(BS[0], BS[1], FB).pose({ armL: [130 - 110 * pt, 36, 0], armR: [130 - 110 * pt, 36, 0], head: [4, yawTo(BS, FB, DS) * pt, 0], auto: { blink: pt < 0.5 } })
        .expr(pt > 0.5 ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.5, 0] } : { eyes: 'sad', brows: 'worried', mouth: 'wobble', look: [0.3, 0.5] });
    } },
  // 7 ─ "ME?! YOU threw it!"
  { id: 'me', line: 'L05', cuts: 2,
    shots: [beanCam, twoCam],
    sfx: [{ at: 'w:me', name: 'boing', gain: 0.5 }, { at: 'w:you', name: 'pop', gain: 0.6 }],
    act(s, c) {
      const me = c.w('me'), y = c.w('you'), self = backOut(seg(c.t, me - 0.05, me + 0.15)) * (1 - smooth(seg(c.t, y - 0.25, y - 0.1))), pt = backOut(seg(c.t, y - 0.15, y + 0.05));
      s.bean.at(BS[0], BS[1], FB + 14 * pt, 0.05 * sin(sat(seg(c.t, y - 0.1, y + 0.2)) * PI)).pose({ armL: [lerp(20, 58, self), lerp(10, -34, self), 0], armR: [lerp(lerp(20, 58, self), 86, pt), lerp(lerp(10, -34, self), 8, pt), 0], head: [4, yawTo(BS, FB, DS) * 0.7, 0], torso: [5 * pt, 0, 0] })
        .expr({ eyes: pt > 0.5 ? 'angry' : 'shock', brows: pt > 0.5 ? 'angry' : 'raised', mouth: 'scream', look: [0.5, 0] });
      s.dottie.at(DS[0], DS[1], FD).pose({ ...HIPS, head: [2, yawTo(DS, FD, BS) * 0.8, -5] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.5, 0] });
    } },
  // 8 ─ "And YOU ducked."
  { id: 'ducked', line: 'L06',
    shots: [{ ...dotCam, dist: 0.74, yaw: 18 }, twoCam],
    sfx: [{ at: 'w:you', name: 'pop', gain: 0.4 }, { at: 'w:ducked', name: 'wah', gain: 0.6 }],
    act(s, c) {
      const y = c.w('you'), dk = c.w('ducked'), sg = smooth(seg(c.t, dk - 0.1, dk + 0.15)), pt = backOut(seg(c.t, y - 0.12, y + 0.05)) * (1 - sg);
      s.dottie.at(DS[0], DS[1], FD).pose({ armL: [lerp(-8, 24, sg), lerp(30, 62, sg), 40 * sg], armR: [lerp(lerp(-8, 82, pt), 24, sg), lerp(lerp(30, 4, pt), 62, sg), 40 * sg], head: [4, yawTo(DS, FD, BS) * 0.5, 8 * sg], torso: [0, 0, 0], lift: 0.012 * sg })
        .expr({ eyes: sg > 0.5 ? 'closed' : 'half', brows: 'raised', mouth: 'smirk' });
      s.bean.at(BS[0], BS[1], FB + 14).pose({ armL: [20, 10, 0], armR: [20, 10, 0], head: [4, yawTo(BS, FB + 14, DS), 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o' });
    } },
  // 9 ─ the door: "WHAT was that noise?"
  { id: 'door', line: 'L07', music: 'stop', pad: [0.55, 0.15], focus: 'mom',
    shots: [{ ...twoCam, focus: 'bean', dolly: [0, 0, 0] }, { on: 'mom', dist: 1.2, yaw: -14, pitch: -10, fov: 44, up: 0.02 }],
    sfx: [{ at: 0.28, name: 'click', gain: 0.8 }, { at: 0.3, name: 'creak', gain: 0.5 }, { at: 0.32, name: 'ding', gain: 0.25 }],
    act(s, c) {
      const on = c.t >= 0.3, turn = smooth(seg(c.t, 0.32, 0.5));
      if (on) momAt(s, M1, 96).pose({ ...HIPS, head: [-12, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      s.dottie.at(DS[0], DS[1], FD).pose({ armL: [8 + 30 * turn, 8 + 40 * turn, 0], armR: [8 + 30 * turn, 8 + 40 * turn, 0], head: [6, yawTo(DS, FD, on ? M1 : BS, 70) * (on ? turn : 0.8), 0], lift: 0.05 * sin(sat(seg(c.t, 0.3, 0.55)) * PI), auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true, look: [-0.6 * turn, 0] } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.5, 0] });
      s.bean.at(BS[0], BS[1], FB + 14 * (1 - turn)).pose({ armL: [20 + 30 * turn, 10 + 40 * turn, 0], armR: [20 + 30 * turn, 10 + 40 * turn, 0], head: [6, on ? yawTo(BS, FB, M1, 70) * turn : yawTo(BS, FB + 14, DS), 0], lift: 0.05 * sin(sat(seg(c.t, 0.3, 0.55)) * PI), auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true, look: [-0.6 * turn, 0] } : { eyes: 'shock', brows: 'angry', mouth: 'o' });
    } },
  // 10 ─ "Bean broke your ornament!"
  { id: 'blame', line: 'L08', music: 'blame', cuts: 2,
    shots: [twoCam, momCam],
    sfx: [{ at: 'w:bean', name: 'pop', gain: 0.7 }, { at: 'w:ornament', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const b = c.w('bean'), pt = backOut(seg(c.t, b - 0.18, b)), o = c.w('ornament'), wk = smooth(seg(c.t, 0, b + 0.2)), gasp = smooth(seg(c.t, o + 0.1, o + 0.3));
      const mp = mix2(M1, M2, wk);
      momAt(s, mp, lerp(96, FM2, wk)).pose({ ...walk(c, wk > 0.02 && wk < 0.98 ? 0.7 : 0), armL: [lerp(-8, 128, gasp), lerp(30, 30, gasp), 0], armR: [lerp(-8, 128, gasp), 30, 0], head: [-14, 0, 0], torso: [4, 0, 0], auto: { blink: gasp < 0.5 } })
        .expr(gasp > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'o', look: [0, 0.6] } : { eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      s.dottie.at(DS[0], DS[1], FD - 20 * pt, 0.05 * sin(sat(pt) * PI)).pose({ armL: [lerp(38, 84, pt), lerp(48, 14, pt), 0], armR: [lerp(38, 84, pt), lerp(48, -8, pt), 0], head: [8, yawTo(DS, FD - 20, mp) * 0.6, 0], torso: [6 * pt, 0, 0] })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'scream', look: [-0.4, -0.3] });
      s.bean.at(BS[0], BS[1], FB).pose({ armL: [50, 50, 0], armR: [50, 50, 0], head: [8, yawTo(BS, FB, pt > 0.5 ? DS : mp, 70), 0], auto: { blink: false } })
        .expr(pt > 0.5 ? { eyes: 'shock', brows: 'raised', mouth: 'scream', look: [0.6, 0] } : { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true, look: [-0.6, 0] });
    } },
  // 11 ─ "She's LYING! She threw the pillow!"
  { id: 'lying', line: 'L09', cuts: 2,
    shots: [beanCam, threeCam],
    sfx: [{ at: 'w:lying', name: 'thud', gain: 0.5 }, { at: 'w:pillow', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const ly = c.w('lying'), sh = c.w('she', 1), pl = c.w('pillow'), pt = backOut(seg(c.t, ly - 0.15, ly + 0.05)), p2 = smooth(seg(c.t, sh - 0.05, sh + 0.2));
      const hop = Math.abs(sin((c.t - ly) * 11)) * 0.045 * (c.t > ly && c.t < ly + 0.55 ? 1 : 0);
      s.bean.at(BS[0], BS[1], FB + 10, hop).pose({ armR: [lerp(30, 86, pt), lerp(30, 6, pt), 0], armL: [lerp(30, lerp(40, 80, p2), pt), lerp(30, lerp(50, 40, p2), pt), 0], head: [10, yawTo(BS, FB + 10, M2) * 0.7, 0], torso: [6 * pt, 0, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.4, -0.3] });
      s.dottie.at(DS[0], DS[1], FD - 20).pose({ armL: [20, 14, 0], armR: [20, 14, 0], head: [8, yawTo(DS, FD - 20, M2) * 0.6, 0] })
        .expr(c.t > pl ? { eyes: 'sad', brows: 'sad', mouth: 'wobble', look: [-0.4, -0.3] } : { eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.5, 0] });
      momAt(s, M2, FM2).pose({ ...HIPS, head: [-14, yawTo(M2, FM2, c.t > sh ? DS : BS) * 0.6, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.5] });
    } },
  // 12 ─ fake tears: "I told him to stop!"
  { id: 'cry', line: 'L10', cuts: 2,
    shots: [{ ...dotCam, yaw: 6, dist: 0.8 }, { ...dotCam, yaw: 6, dist: 0.62 }],
    sfx: [{ at: 0.1, name: 'wah', gain: 0.4 }, { at: 'w:stop', name: 'squeak', gain: 0.5 }],
    act(s, c) {
      const ii = c.w('i'), st = c.w('stop'), sob = sin(c.t * 15) * (c.t < ii ? 1 : 0.4), peek = c.t > st + 0.3 ? 1 : 0;
      s.dottie.at(DS[0], DS[1], FD - 20).pose({ armL: [112 + sob * 4, 26, 0], armR: [112 - sob * 4, 26 - 20 * peek, 0], head: [-8 + sob * 3, yawTo(DS, FD - 20, M2) * 0.5, 0], torso: [8, 0, sob * 1.5], lift: Math.max(0, sob) * 0.012 })
        .expr(peek ? { eyes: 'half', brows: 'sad', mouth: 'smirk', look: [-0.8, 0] } : { eyes: 'closed', brows: 'sad', mouth: 'wobble', blush: 0.5 });
      s.bean.at(BS[0], BS[1], FB + 10).pose({ armL: [40, 60, 0], armR: [40, 60, 0], head: [8, yawTo(BS, FB + 10, DS), 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o' });
      momAt(s, M2, FM2).pose({ armL: [30, 20, 0], armR: [30, 20, 0], head: [-14, yawTo(M2, FM2, DS) * 0.6, 6] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', look: [0.3, 0.5] });
    } },
  // 13 ─ "Bean! Go to your room!"
  { id: 'room', line: 'L11', cuts: 2,
    shots: [momCam, { ...beanCam, dist: 0.74, yaw: -34 }],
    sfx: [{ at: 'w:bean', name: 'thud', gain: 0.6 }, { at: 'w:room', name: 'sting', gain: 0.4 }, { at: -0.25, name: 'wah', gain: 0.5 }],
    act(s, c) {
      const go = c.w('go'), pt = backOut(seg(c.t, go - 0.15, go + 0.05)), rm = c.w('room'), sad = smooth(seg(c.t, rm, rm + 0.3));
      momAt(s, M2, FM2).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 20, pt), lerp(30, 96, pt), 0], head: [-14, yawTo(M2, FM2, BS) * 0.25, 0], torso: [6, -12 * pt, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0, 0.5] });
      s.bean.at(BS[0], BS[1], FB - 30).pose({ armL: [lerp(40, 8, sad), lerp(60, 8, sad), 0], armR: [lerp(40, 8, sad), lerp(60, 8, sad), 0], head: [lerp(18, -18, sad), yawTo(BS, FB - 30, M2) * (1 - sad), 0], torso: [8 * sad, 0, 0], auto: { blink: false } })
        .expr(sad > 0.5 ? { eyes: 'sad', brows: 'sad', mouth: 'wobble', look: [0, 0.6] } : { eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.3, -0.5] });
      s.dottie.at(DS[0], DS[1], FD - 20).pose({ armL: [112, 26, 0], armR: [112, 6, 0], head: [-6, yawTo(DS, FD - 20, BS) * 0.5, 0] }).expr({ eyes: 'half', brows: 'sad', mouth: 'smirk', look: [-0.8, 0] });
    } },
  // 14 ─ behind Mom's back: "Night night, Bean."
  { id: 'night', line: 'L12', pad: [0.1, 0.2],
    shots: [{ ...dotCam, dist: 0.66, yaw: 16, pitch: 2 }],
    sfx: [{ at: 'w:night', name: 'plink', gain: 0.4 }, { at: 'w:bean', name: 'squeak', gain: 0.4 }],
    act(s, c) {
      const wv = sin(c.t * 15) * 12;
      s.dottie.at(DS[0], DS[1], FD - 6).pose({ armL: [-8, 30, 0], armR: [70, 30 + wv, 0], head: [2, 0, -8], torso: [0, 0, 4] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', blush: 0.4, look: [-0.5, 0] });
      const u = smooth(c.u), bp = mix2(BS, [-0.95, -0.05], u);
      s.bean.at(bp[0], bp[1], lerp(FB - 30, faceTo(BS, BD), u)).pose({ ...walk(c, 0.5), armL: [8, 8, 0], armR: [8, 8, 0], head: [-22, 0, 0], torso: [10, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
      momAt(s, M2, FM2).pose({ ...HIPS, head: [-14, yawTo(M2, FM2, bp) * 0.7, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0, 0.5] });
    } },
  // 15 ─ Mom picks up the pillow: "Wait… who can throw THAT far?"   (no music)
  { id: 'wait', line: 'L13', music: 'stop', cuts: 2, focus: 'mom',
    shots: [{ pos: [-1.0, 0.82, 1.62], look: [-0.62, 0.86, -0.6], fov: 52, focus: 'mom' }, { on: 'mom', dist: 1.05, yaw: -6, pitch: -6, fov: 46 }],
    sfx: [{ at: 0.05, name: 'tick', gain: 0.5 }, { at: 'w:wait', name: 'pop', gain: 0.4 }, { at: 'w:who', name: 'tick', gain: 0.5 }, { at: 'w:that', name: 'ding', gain: 0.4 }],
    act(s, c) {
      const wt = c.w('wait'), who = c.w('who'), th = c.w('that'), go = smooth(seg(c.t, 0, wt + 0.25)), bend = sin(sat(seg(c.t, wt + 0.1, who - 0.15)) * PI), has = c.t > (wt + 0.1 + who - 0.15) / 2;
      const mp = mix2(M2, M3, go), look = smooth(seg(c.t, th - 0.2, th + 0.1));
      const m = momAt(s, mp, lerp(FM2, FM3, go)).pose({ ...walk(c, go > 0.02 && go < 0.98 ? 0.7 : 0), armL: [-8, 30, 0], armR: [has ? 24 : 40 * bend, has ? 14 : 10, 0], head: [-10 + 26 * look - 20 * bend, 10 * (1 - look), 0], torso: [46 * bend, 0, 0] })
        .expr(look > 0.5 ? { eyes: 'open', brows: 'skeptic', mouth: 'flat', look: [0.3, -0.3] } : { eyes: 'open', brows: 'raised', mouth: 'o', look: [0, 0.5] });
      if (has) { m.hold('mp', s.pMom, true, 'R'); s.pMom.position.set(0.02, -0.38, 0.03); s.pMom.rotation.set(0, PI / 2, 0); s.pMom.scale.setScalar(1 / 1.65); } else { s.pFly.visible = true; s.pFly.position.set(...PFLOOR); s.pFly.rotation.set(PI / 2 - 0.12, 0.5, 0); }
      const u = smooth(seg(c.t, 0, who)), bp = mix2([-0.95, -0.05], BD, u);
      s.bean.at(bp[0], bp[1], faceTo(BS, BD)).pose({ ...walk(c, u < 0.98 ? 0.5 : 0), armL: [8, 8, 0], armR: [8, 8, 0], head: [-22, 0, 0], torso: [10, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
      s.dottie.at(DS[0], DS[1], FD - 6).pose({ ...HIPS, head: [2, yawTo(DS, FD - 6, mp) * 0.5, -6] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smirk', blush: 0.4 });
    } },
  // 16 ─ "ME! I'm the best thrower EVER!"
  { id: 'best', line: 'L14', music: 'play', cuts: 3,
    shots: [dotCam, { ...twoCam, pos: [0.5, 1.0, 1.25], look: [0.38, 0.72, -0.8], fov: 46, focus: 'dottie' }, { ...dotCam, dist: 0.7, yaw: 10 }],
    sfx: [{ at: 'w:me', name: 'boing', gain: 0.6 }, { at: 'w:best', name: 'pop', gain: 0.5 }, { at: 'w:thrower', name: 'whoosh', gain: 0.6 }, { at: 'w:ever', name: 'sparkle', gain: 0.7 }],
    act(s, c) {
      const me = c.w('me'), be = c.w('best'), thw = c.w('thrower'), ev = c.w('ever');
      const up = backOut(seg(c.t, me - 0.05, me + 0.15)), flex = smooth(seg(c.t, be - 0.12, be + 0.1)), thr = seg(c.t, thw, thw + 0.35), vv = backOut(seg(c.t, ev - 0.1, ev + 0.1));
      let aL = [lerp(-8, 30, flex), lerp(30, 80, flex), 0], aR = [lerp(lerp(-8, 176, up), 30, flex), lerp(lerp(30, 12, up), 80, flex), 0];
      if (c.t >= thw && c.t < ev - 0.1) { aR = [lerp(200, 50, easeIn(thr)), 10, 0]; aL = [30, 30, 0]; }
      if (vv > 0) { aL = [lerp(aL[0], 168, vv), lerp(aL[1], 34, vv), 0]; aR = [lerp(aR[0], 168, vv), lerp(aR[1], 34, vv), 0]; }
      const hop = Math.abs(sin((c.t - me) * 10)) * 0.04 * (c.t < be ? 1 : 0) + 0.06 * sin(sat(seg(c.t, ev - 0.1, ev + 0.25)) * PI);
      s.dottie.at(DS[0], DS[1], FD + 10, hop).pose({ armL: aL, armR: aR, head: [6, 0, 4 * sin(c.t * 6)], torso: [-4, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
      const m = momAt(s, M3, FM3).pose({ armL: [-8, 30, 0], armR: [24, 14, 0], head: [-6, yawTo(M3, FM3, DS) * 0.7, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.4, 0.3] });
      m.hold('mp', s.pMom, true, 'R'); s.pMom.position.set(0.02, -0.38, 0.03); s.pMom.rotation.set(0, PI / 2, 0); s.pMom.scale.setScalar(1 / 1.65);
      s.bean.at(BD[0], BD[1], lerp(faceTo(BS, BD), faceTo(BD, DS), smooth(seg(c.t, be, be + 0.4)))).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [4, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
    } },
  // 17 ─ "…Oops."   (the music stops)
  { id: 'oops', line: 'L15', music: 'stop', pad: [0.5, 0.25],
    shots: [{ ...dotCam, dist: 0.6, yaw: 10, pitch: 2 }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.6 }, { at: 0.24, name: 'cricket', gain: 0.5 }, { at: 'w:oops', name: 'squeak', gain: 0.5 }],
    act(s, c) {
      const o = c.w('oops'), dn = smooth(seg(c.t, o - 0.05, o + 0.3)), lk = smooth(seg(c.t, 0.12, 0.3));
      s.dottie.at(DS[0], DS[1], FD + 10).pose({ armL: [lerp(168, 60, dn), lerp(34, 40, dn), 0], armR: [lerp(168, 60, dn), lerp(34, 40, dn), 0], head: [6, -30 * lk * (1 - dn * 0.5), 0], torso: [-4, 0, tremble(c, 0.3 * lk)], auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.8 * lk, 0] });
      const m = momAt(s, M3, FM3).pose({ armL: [-8, 30, 0], armR: [24, 14, 0], head: [-6, yawTo(M3, FM3, DS) * 0.7, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'smirk', look: [0.4, 0.3] });
      m.hold('mp', s.pMom, true, 'R'); s.pMom.position.set(0.02, -0.38, 0.03); s.pMom.rotation.set(0, PI / 2, 0); s.pMom.scale.setScalar(1 / 1.65);
      s.bean.at(BD[0], BD[1], faceTo(BD, DS)).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [4, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 18 ─ "BUSTED!"
  { id: 'busted', line: 'L16', music: 'blame', pad: [0.05, 0.1],
    shots: [{ on: 'bean', dist: 0.84, yaw: 30, pitch: 0, fov: 44 }],
    sfx: [{ at: 'w:busted', name: 'pop', gain: 0.6 }, { at: 'w:busted', name: 'kaching', gain: 0.5 }],
    act(s, c) {
      const b = c.w('busted'), pt = backOut(seg(c.t, b - 0.15, b + 0.05)), lf = sin(c.t * 18) * (c.t < b ? 1 : 0.5);
      s.bean.at(BD[0], BD[1], faceTo(BD, DS), Math.abs(sin(c.t * 10)) * 0.04).pose({ armR: [lerp(30, 86, pt), lerp(40, 4, pt), 0], armL: [lerp(30, 50, pt), lerp(40, -40, pt), 0], head: [8 + lf * 3, 0, 0], torso: [-6 + lf * 2, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5 });
      s.dottie.at(DS[0], DS[1], FD + 10).pose({ armL: [60, 40, 0], armR: [60, 40, 0], head: [6, -20, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      const m = momAt(s, M3, FM3).pose({ armL: [-8, 30, 0], armR: [24, 14, 0], head: [-6, 30, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'smirk' });
      m.hold('mp', s.pMom, true, 'R'); s.pMom.position.set(0.02, -0.38, 0.03); s.pMom.rotation.set(0, PI / 2, 0); s.pMom.scale.setScalar(1 / 1.65);
    } },
  // 19 ─ "Dottie… MY turn."
  { id: 'myturn', line: 'L17', music: 'finale', cuts: 2, focus: 'mom',
    shots: [{ on: 'mom', dist: 1.1, yaw: -4, pitch: -8, fov: 46, up: 0.06 }, { on: 'dottie', dist: 0.78, yaw: 42, pitch: 0, fov: 44 }],
    sfx: [{ at: 'w:dottie', name: 'sting', gain: 0.4 }, { at: 'w:my', name: 'whoosh', gain: 0.6 }, { at: 'w:turn', name: 'boing', gain: 0.5 }],
    act(s, c) {
      const my = c.w('my'), up = backOut(seg(c.t, my - 0.15, my + 0.15)), pat = sin(c.t * 9) * 6 * (1 - up), back = smooth(seg(c.t, 0.15, my - 0.1));
      const m = momAt(s, M3, FM3);
      if (up > 0.3) pillowUp(m, s.pMom, lerp(120, 178, up), 1 / 1.65, 8); else { m.pose({ armL: [50 + pat, -30, 0], armR: [24, 14, 0] }); m.hold('mp', s.pMom, true, 'R'); s.pMom.position.set(0.02, -0.38, 0.03); s.pMom.rotation.set(0, PI / 2, 0); s.pMom.scale.setScalar(1 / 1.65); }
      m.pose({ head: [-10, 6, 0], torso: [-4 * up, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: up > 0.5 ? 'grin' : 'smirk', look: [0.2, 0.3] });
      const dp = mix2(DS, DE, back);
      s.dottie.at(dp[0], dp[1], lerp(FD + 10, faceTo(DE, M3), back)).pose({ ...walk(c, back > 0.02 && back < 0.98 ? -0.6 : 0), armL: [60 + 30 * back, 40, 0], armR: [60 + 30 * back, 40, 0], head: [12, 0, 0], torso: [-8 * back, 0, tremble(c, 0.4)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: back > 0.5 ? 'wobble' : 'teeth', sweat: true, look: [0, -0.4] });
      s.bean.at(BD[0], BD[1], faceTo(BD, M3)).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [8, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 20 ─ button: "Mom, NO! Not near the tree!"  → her backswing hits it → loops into "Dottie, NO! Not near Mom's ornament!"
  { id: 'tree', line: 'L18', pad: [0.07, 0.5], cuts: 3,
    shots: [{ on: 'bean', dist: 0.84, yaw: 34, pitch: 0, fov: 44 }, momTree, { pos: [0.42, 0.5, 0.4], look: [-0.38, 1.15, -1.5], fov: 64, focus: [-0.4, 1.0, -1.2], dolly: [0, 0, 0], shake: 0.4 }],
    sfx: [{ at: 'w:no', name: 'pop', gain: 0.5 }, { at: 'w:not', name: 'thud', gain: 0.8 }, { at: 'w:not', name: 'sleigh', gain: 0.8 }, { at: 'w:near', name: 'rattle', gain: 0.5 }, { at: 'w:tree', name: 'creak', gain: 0.9 }, { at: -0.42, name: 'sleigh', gain: 0.7 }, { at: -0.3, name: 'rumble', gain: 0.5 }],
    act(s, c) {
      const no = c.w('no'), nt = c.w('not'), tr = c.w('tree'), sw = smooth(seg(c.t, nt - 0.25, nt)), bump = c.t >= nt ? Math.exp(-(c.t - nt) * 3) : 0, tip = easeIn(seg(c.t, tr - 0.1, c.dur + 0.05)) ** 0.7;
      s.tree.rotation.z += 0.05 * bump * sin((c.t - nt) * 30); s.tree.rotation.x += 0.5 * tip + 0.04 * bump * cos((c.t - nt) * 24);
      s.star.rotation.z = 0.5 * bump * sin((c.t - nt) * 18) + 0.6 * tip;
      const m = pillowUp(momAt(s, M3, FM3), s.pMom, lerp(178, 214, sw) - 10 * tip, 1 / 1.65, 8);
      const lookUp = smooth(seg(c.t, tr + 0.1, tr + 0.35));
      m.pose({ head: [-10 + 40 * lookUp, 6 + 30 * lookUp, 0], torso: [-10 * sw, 0, 0] }).expr(lookUp > 0.5 ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [0, -0.7] } : { eyes: 'half', brows: 'angry', mouth: 'grin', look: [0.2, 0.3] });
      const wv = sin(c.t * 17) * 14;
      s.bean.at(BD[0], BD[1], faceTo(BD, M3), Math.abs(sin(c.t * 10)) * 0.04).pose({ armL: [150 + wv, 30, 0], armR: [150 - wv, 30, 0], head: [10, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      s.dottie.at(DE[0], DE[1], faceTo(DE, M3)).pose({ armL: [130, 36, 0], armR: [130, 36, 0], head: [12 + 16 * lookUp, 0, 0], torso: [-8, 0, tremble(c, 0.5)], auto: { blink: false } })
        .expr({ eyes: lookUp > 0.5 ? 'shock' : 'wince', brows: 'worried', mouth: lookUp > 0.5 ? 'scream' : 'teeth', sweat: true, look: [0, -0.6 * lookUp] });
    } },
];
