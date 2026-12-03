// dec03b — "When your sister eats Mom's SECRET ice cream"  (dec02c recipe: toy family, the cozy room at night, ~40 s)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Mom's secret ice cream tub is empty. Dottie is visibly frozen (shivering, icy cheeks, an icicle on her nose) and blames Bean anyway.
// Mom's trap baits her pride: "Whoever ate it ALL in one go is a real CHAMPION." "In TEN seconds! ...Oops." Fake sob: "The ice cream MADE me do it!"
// Button: Mom licks the last bit off the lid, gets brain freeze and grows her own icicle; Dottie peeks back in: "Then why are YOU shivering?"
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks (as dec02c)
const TREE = [-0.25, -1.9];
const DL = [-0.42, -0.85], BR = [0.4, -0.8];                 // Dottie left, Bean right
const MM = [-0.98, -0.4];                                    // Mom next to Dottie
const PEEK = [0.3, -0.15];                                  // Dottie peeks back in at the end
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;
const FM = faceTo(MM, [0, -0.8]);
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const HUG = { armL: [52, -28, 0], armR: [52, -28, 0] };       // arms wrapped round herself (cold)
const shiver = (c, k = 1) => sin(c.T * 47) * 0.006 * k;       // x jitter in metres

// ---- shared camera setups (proven in dec02c)
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.15, yaw: -38, pitch: 4, fov: 46 };
const threeCam = { pos: [0.9, 1.3, 1.45], look: [-0.45, 0.8, -0.6], fov: 60, focus: 'dottie' };
const dotCU = { ...dotCam, dist: 0.62, yaw: -12, pitch: 2 };

// ---- props built in code (setup runs once)
const PINK = '#ff8fbf', ICE = '#cfeeff';
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const transp = (m, op) => { m.material.transparent = true; m.material.opacity = op; m.material.depthWrite = false; return m; };
function icicle(s, head) {                                   // on the nose, in head-local space (cylinder head, face front at +z)
  const g = s.prim('group', [], { parent: head, pos: [0, 0.122, 0.158] });
  transp(s.prim('cyl', [0.02, 0.0, 0.1], { color: ICE, emissive: '#9fd8ff', ei: 0.3, rough: 0.08, metal: 0.1, parent: g, pos: [0, -0.048, 0.006], cast: false }), 0.92);
  s.prim('sphere', [0.016], { color: '#ffffff', emissive: '#d6f1ff', ei: 0.35, rough: 0.1, parent: g, pos: [0, 0.0, 0.0], cast: false });
  return g;
}
export function setup(s) {
  // ---- Christmas tree in front of the window (same as dec02b/c, it is December in the room)
  const tree = s.prim('group', [], { pos: [TREE[0], 0, TREE[1]] });
  s.prim('cyl', [0.06, 0.07, 0.3], { color: '#6b4226', rough: 0.8, parent: tree, pos: [0, 0.15, 0] });
  const layers = [[0.5, 0.56, 0.5], [0.4, 0.5, 0.85], [0.3, 0.46, 1.17], [0.19, 0.4, 1.47]];
  for (const [r, h, y] of layers) s.prim('cyl', [0, r, h], { color: '#2e8a4c', rough: 0.85, parent: tree, pos: [0, y, 0] });
  const star = s.prim('group', [], { parent: tree, pos: [0, 1.73, 0] });
  for (const rz of [0, PI / 4]) s.prim('box', [0.15, 0.15, 0.035], { color: '#ffd84a', emissive: '#ffc93a', ei: 2.6, parent: star, rot: [0, 0, rz], cast: false });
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
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 }); }

  // ---- Mom's secret ice cream tub (held upside down) and its lid; one pink drip falls out
  s.tub = s.prim('group', []); s.scene.remove(s.tub);
  s.prim('cyl', [0.075, 0.062, 0.11], { color: PINK, rough: 0.45, parent: s.tub });
  s.prim('cyl', [0.0765, 0.0715, 0.018], { color: '#ffffff', rough: 0.5, parent: s.tub, pos: [0, 0.01, 0] });            // white label band
  s.prim('cyl', [0.03, 0.03, 0.002], { color: '#e23b6d', rough: 0.4, parent: s.tub, pos: [0, 0.011, 0.07], rot: [PI / 2, 0, 0] });   // little heart-ish logo dot
  s.prim('cyl', [0.066, 0.066, 0.004], { color: '#f6d9e3', rough: 0.7, parent: s.tub, pos: [0, 0.054, 0] });            // the empty, licked-clean inside
  s.prim('box', [0.012, 0.13, 0.006], { color: '#ffe9a8', rough: 0.6, parent: s.tub, pos: [0.03, 0.09, 0.0], rot: [0, 0, 0.35] });   // a spoon still in it
  s.lid = s.prim('group', []); s.scene.remove(s.lid);
  s.prim('cyl', [0.079, 0.079, 0.012], { color: PINK, rough: 0.45, parent: s.lid });
  s.prim('cyl', [0.06, 0.06, 0.004], { color: '#fff3f8', rough: 0.35, parent: s.lid, pos: [0, -0.008, 0] });           // ice cream left on the underside
  s.drip = s.prim('sphere', [0.012], { color: PINK, rough: 0.3, cast: false });
  s.puddle = s.prim('cyl', [0.03, 0.03, 0.003], { color: PINK, rough: 0.2, cast: false });

  // ---- icicles: Dottie's from the start, Mom's grows at the brain freeze; the "decoration" bauble on Dottie's
  s.iceD = icicle(s, s.dottie.head);
  s.bauble = s.prim('group', [], { parent: s.iceD, pos: [0, -0.1, 0.008] });
  s.prim('box', [0.002, 0.012, 0.002], { color: '#d9b14a', metal: 0.6, rough: 0.3, parent: s.bauble, pos: [0, -0.006, 0] });
  s.prim('sphere', [0.014], { color: '#e8323c', rough: 0.2, metal: 0.45, parent: s.bauble, pos: [0, -0.024, 0] });
  s.iceM = icicle(s, s.mom.head);

  // ---- cold breath puffs (white, from the mouth) and frost sparkles round Mom at the brain freeze
  s.puffs = [];
  for (let i = 0; i < 8; i++) s.puffs.push({ m: transp(s.prim('sphere', [0.03], { color: '#ffffff', rough: 1, cast: false }), 0.5), a: rnd(i + 3) * 2 * PI, d: rnd(i + 5) });
  s.frost = [];
  for (let i = 0; i < 16; i++) { const col = i % 3 ? '#cdeeff' : '#ffffff'; s.frost.push({ m: s.prim('sphere', [0.008 + 0.008 * rnd(i + 11)], { color: col, emissive: col, ei: 1.6, cast: false }), a: rnd(i + 1) * 2 * PI, h: rnd(i + 2), r: 0.18 + 0.12 * rnd(i + 4) }); }
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'blame', 'why', 'notshiv', 'icicle', 'deco', 'hmm', 'champ', 'brag', 'oops', 'busted', 'sob', 'room', 'lick', 'freeze', 'peek'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(n); if (o) o.visible = false; }
  s.setClock('8:15'); s.setLights(1); s.setDoor(1);
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = 5 + 0.6 * sin(c.T * 3.1);
  const i = I[c.id];
  s.iceD.visible = true; s.iceD.scale.setScalar(1); s.iceD.rotation.set(0.12 * sin(c.T * 9) * 0.3, 0, 0);
  s.bauble.visible = i > I.deco || (c.id === 'deco' && c.t > c.w('dddecoration'));
  s.bauble.rotation.set(0, 0, 0.25 * sin(c.T * 4));
  s.iceM.visible = false; s.drip.visible = false; s.puddle.visible = i >= I.hook && i < I.lick;
  s.puddle.position.set(MM[0] + 0.3, 0.026, MM[1] + 0.12);
  if (c.id === 'hook') s.puddle.scale.setScalar(Math.max(0.01, sat((c.t - 0.75) / 0.25)));
  for (const p of s.puffs) p.m.visible = false;
  for (const p of s.frost) p.m.visible = false;
}
// held props: k = 1 / character scale
function holdTub(ch, s, a, k, flip = PI, shake = 0) { ch.hold('tub', s.tub, true, 'R'); s.tub.position.set(0, -0.44, 0.06); s.tub.rotation.set(rad(a) + flip + shake, 0, shake * 0.6); s.tub.scale.setScalar(k); return ch; }
function holdLid(ch, s, a, k) { ch.hold('lid', s.lid, true, 'R'); s.lid.position.set(0, -0.45, 0.05); s.lid.rotation.set(rad(a), 0, 0); s.lid.scale.setScalar(k); return ch; }
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
const dot = (s, x, z, f, c, k = 1) => s.dottie.at(x + shiver(c, k), z, f);
// a point in front of a character's mouth, in world space
function mouthPt(ch, fwd = 0.16, up = -0.04) { const h = ch.headPos(), f = ch.facing(); return [h.x + sin(f) * fwd, h.y + up, h.z + cos(f) * fwd]; }
// little white breath clouds while a cold character talks (t0 = when the puff starts)
function breath(s, ch, c, t0) {
  const tau = c.t - t0; if (tau < 0 || tau > 1.2) return;
  const A = mouthPt(ch, 0.15, -0.06), f = ch.facing() + 0.9;
  for (const p of s.puffs) { const u = sat(tau * 1.1 - p.d * 0.25); if (u <= 0 || u >= 1) continue; p.m.visible = true; const r = 0.015 + 0.05 * u;
    p.m.position.set(A[0] + sin(f) * 0.2 * u + sin(p.a) * r, A[1] + 0.06 * u + cos(p.a) * r * 0.5, A[2] + cos(f) * 0.2 * u + cos(p.a * 1.3) * r);
    p.m.scale.setScalar(0.35 + 0.7 * u); p.m.material.opacity = 0.4 * (1 - u); }
}

export const beats = [
  // 1 ─ HOOK: Mom shakes the empty tub upside down: "WHO ate my SECRET ice cream?!"  -> wide: Dottie frozen solid next to her
  { id: 'hook', line: 'L01', music: 'play', pad: [0.1, 0.2], cutAt: ['w:ice-0.05'],
    shots: [{ ...momCam, dist: 1.0, yaw: -30, pitch: 6 }, threeCam],
    sfx: [{ at: 0.0, name: 'rattle', gain: 0.5 }, { at: 'w:secret', name: 'sting', gain: 0.4 }, { at: 'w:ice', name: 'shiver', gain: 0.6 }, { at: 0.95, name: 'squish', gain: 0.4 }],
    act(s, c) {
      const sh = sin(c.T * 26) * 0.25 * (1 - smooth(seg(c.t, 1.6, 2.0)));
      const m = momAt(s, MM, FM).pose({ armL: [60, 20, 0], armR: [100, 6, 0], head: [-8, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.3, 0.4] });
      holdTub(m, s, 100, 1 / 1.65, PI, sh);
      const u = seg(c.t, 0.25, 0.95); if (u > 0 && u < 1) { s.drip.visible = true; s.drip.position.set(MM[0] + 0.3, lerp(1.0, 0.03, easeIn(u)), MM[1] + 0.12); }
      dot(s, DL[0], DL[1], FD, c).pose({ ...HUG, head: [8, yawTo(DL, FD, MM) * 0.6, 0], squash: 0.98 }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', frost: 1, look: [-0.5, -0.2] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [6, yawTo(BR, FB, MM) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [-0.6, -0.2] });
    } },
  // 2 ─ Dottie, shivering, points at Bean: "B-b-Bean did it!"  (breath cloud)
  { id: 'blame', line: 'L02', pad: [0.05, 0.15],
    shots: [{ ...dotCam, dist: 0.8, yaw: -16 }],
    sfx: [{ at: 0.0, name: 'shiver', gain: 0.5 }, { at: 'w:did', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const d = c.w('did'), pt = backOut(seg(c.t, d - 0.25, d - 0.05));
      dot(s, DL[0], DL[1], FD + 8 * pt, c).pose({ armL: [52, -28, 0], armR: [lerp(52, 86, pt), lerp(-28, 4, pt), 0], head: [10, 0, 0], torso: [4 * pt, 0, 0] })
        .expr({ eyes: 'open', brows: 'raised', mouth: pt > 0.5 ? 'grin' : 'teeth', frost: 1, look: [0.5, 0] });
      breath(s, s.dottie, c, d - 0.1);
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.5, 0] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
      holdTub(s.mom, s, -8, 1 / 1.65, 0);
    } },
  // 3 ─ Bean: "Then why are YOU shivering?!"
  { id: 'why', line: 'L03', pad: [0.05, 0.15],
    shots: [beanCam],
    sfx: [{ at: 'w:you', name: 'boing', gain: 0.45 }],
    act(s, c) {
      const a = c.w('you'), pt = backOut(seg(c.t, a - 0.15, a + 0.05));
      s.bean.at(BR[0], BR[1], FB - 10 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 88, pt), lerp(30, 2, pt), 0], head: [8, yawTo(BR, FB, DL) * 0.7, 0], torso: [6 * pt, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.5, -0.1] });
      dot(s, DL[0], DL[1], FD + 8, c).pose({ armL: [52, -28, 0], armR: [86, 4, 0], head: [10, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'teeth', frost: 1 });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown', look: [0.4, 0.4] });
      holdTub(s.mom, s, -8, 1 / 1.65, 0);
    } },
  // 4 ─ Dottie, rattling all over: "I'm N-N-NOT shivering!"
  { id: 'notshiv', line: 'L04', pad: [0.05, 0.15],
    shots: [{ ...dotCU, shake: 0.25 }, { ...dotCam, dist: 0.8, yaw: -30, pitch: 2 }], cutAt: ['w:nnnot-0.05'],
    sfx: [{ at: 0.0, name: 'shiver', gain: 0.6 }, { at: 'w:nnnot', name: 'rattle', gain: 0.35 }],
    act(s, c) {
      dot(s, DL[0], DL[1], FD - 4, c, 2).pose({ ...HUG, head: [6, yawTo(DL, FD - 4, MM) * 0.5, 4 * sin(c.T * 40)], squash: 0.97, auto: { blink: false } })
        .expr({ eyes: 'squint', brows: 'worried', mouth: 'teeth', frost: 1, blush: 0.2 });
      breath(s, s.dottie, c, c.w('nnnot') - 0.1);
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [-0.6, 0] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.4] });
      holdTub(s.mom, s, -8, 1 / 1.65, 0);
    } },
  // 5 ─ Bean: "You have an ICICLE on your nose!"  -> extreme close-up of the icicle
  { id: 'icicle', line: 'L05', pad: [0.05, 0.25], cutAt: ['w:icicle+0.15'],
    shots: [{ ...beanCam, yaw: 10 }, { ...dotCU, dist: 0.52, yaw: -8, pitch: 2, dolly: [0, 0, -0.03] }],
    sfx: [{ at: 'w:icicle', name: 'ding', gain: 0.6 }, { at: 'w:icicle+0.15', name: 'freeze', gain: 0.5 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.2));
      s.bean.at(BR[0], BR[1], FB - 10 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 88, pt), lerp(30, 2, pt), 0], head: [8, yawTo(BR, FB, DL) * 0.8, 0], torso: [6 * pt, 0, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'scream', look: [-0.6, 0] });
      dot(s, DL[0], DL[1], FD + 4, c).pose({ ...HUG, head: [4, 0, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', frost: 1, look: [0, 0.6] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.4] });
      holdTub(s.mom, s, -8, 1 / 1.65, 0);
    } },
  // 6 ─ Dottie, sweetly: "It's a... d-d-decoration."  -> a red bauble pops onto the icicle tip
  { id: 'deco', line: 'L06', pad: [0.05, 0.35],
    shots: [{ ...dotCam, dist: 0.8, yaw: -18, pitch: 2 }, { ...dotCam, dist: 0.68, yaw: -10, pitch: 3 }], cutAt: ['w:dddecoration-0.1'],
    sfx: [{ at: 0.02, name: 'sparkle', gain: 0.5 }, { at: 'w:dddecoration', name: 'jingle', gain: 0.5 }, { at: 'w:dddecoration', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const d = c.w('dddecoration'), hand = smooth(seg(c.t, d - 0.35, d)) * (1 - smooth(seg(c.t, d + 0.15, d + 0.45)));
      dot(s, DL[0], DL[1], FD - 6, c, 0.7).pose({ armL: [52, -28, 0], armR: [lerp(52, 128, hand), lerp(-28, -16, hand), 0], head: [6, yawTo(DL, FD - 6, MM) * 0.5, 10 * sin(c.t * 3)] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', frost: 1, blush: 0.5 });
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [88, 2, 0], head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o', look: [-0.6, 0] });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.4] });
      holdTub(s.mom, s, -8, 1 / 1.65, 0);
    } },
  // 7 ─ Mom, thinking out loud: "Hmm. That ice cream was SUPER cold."  (music stops)
  { id: 'hmm', line: 'L07', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:super-0.05'],
    shots: [{ ...momCam, yaw: -42, dist: 1.05 }, threeCam],
    sfx: [{ at: 'w:hmm', name: 'tick', gain: 0.5 }, { at: 'w:super', name: 'tick', gain: 0.4 }],
    act(s, c) {
      const chin = smooth(seg(c.t, 0.0, 0.4));
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 110, chin), lerp(30, -20, chin), 0], head: [-10, yawTo(MM, FM, DL) * 0.5, 8], torso: [2, 0, 0] })
        .expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.4, 0.3] });
      dot(s, DL[0], DL[1], FD, c).pose({ ...HUG, head: [6, yawTo(DL, FD, MM) * 0.7, 0] }).expr({ eyes: 'open', brows: 'worried', mouth: 'teeth', frost: 1, look: [-0.5, -0.1] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, MM) * 0.6, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, -0.2] });
    } },
  // 8 ─ Mom, impressed (the bait): "Whoever ate it ALL in one go... is a real CHAMPION."  -> Dottie lights up
  { id: 'champ', line: 'L08', pad: [0.05, 0.2], cutAt: ['w:is-0.05'],
    shots: [{ on: 'mom', dist: 1.05, yaw: -30, pitch: 2, fov: 46 }, { ...dotCU, dolly: [0, 0, -0.04] }],
    sfx: [{ at: 'w:all', name: 'tick', gain: 0.35 }, { at: 'w:champion', name: 'sparkle', gain: 0.7 }, { at: 'w:champion', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      const ch = c.w('champion'), glow = smooth(seg(c.t, ch - 0.2, ch + 0.3));
      momAt(s, MM, FM).pose({ armL: [20, 40, 0], armR: [20, 40, 0], head: [-6, yawTo(MM, FM, DL) * 0.5, -6], torso: [4, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [0.4, 0.3] });
      dot(s, DL[0], DL[1], FD, c, 1 - glow).pose({ armL: [lerp(52, -8, glow), lerp(-28, 20, glow), 0], armR: [lerp(52, -8, glow), lerp(-28, 20, glow), 0], head: [6 + 6 * glow, yawTo(DL, FD, MM) * 0.6, 0], auto: { blink: false } })
        .expr(glow > 0.4 ? { eyes: 'wide', brows: 'raised', mouth: 'grin', frost: 1, blush: 0.5 } : { eyes: 'open', brows: 'worried', mouth: 'teeth', frost: 1, look: [-0.5, -0.1] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, MM) * 0.6, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
    } },
  // 9 ─ Dottie leaps, arms up: "In TEN seconds! I'm the FASTEST in the whole world!"
  { id: 'brag', line: 'L09', music: 'blame', pad: [0.05, 0.15], cutAt: ['w:im-0.05'],
    shots: [{ ...dotCam, dist: 1.0, yaw: -16, pitch: 4 }, threeCam],
    sfx: [{ at: 'w:ten', name: 'boing', gain: 0.5 }, { at: 'w:fastest', name: 'whoosh', gain: 0.5 }, { at: 'w:world', name: 'jingle', gain: 0.4 }],
    act(s, c) {
      const t1 = c.w('ten'), up = backOut(seg(c.t, t1 - 0.25, t1)), hop = Math.abs(sin((c.t - t1) * 7)) * 0.06 * (c.t > t1 ? 1 : 0);
      s.dottie.at(DL[0], DL[1], FD - 6, hop).pose({ armL: [lerp(-8, 165, up), lerp(20, 25, up), 0], armR: [lerp(-8, 165, up), lerp(20, 25, up), 0], head: [12, yawTo(DL, FD - 6, MM) * 0.4, 6 * sin(c.T * 5)], torso: [-6, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', frost: 0.7, blush: 0.5 });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0.4] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
    } },
  // 10 ─ frozen mid-celebration: "...Oops."  (arms still up, slowly sinking)
  { id: 'oops', line: 'L10', music: 'stop', pad: [0.05, 0.2],
    shots: [{ ...dotCU, dist: 0.74, dolly: [0, 0, -0.04] }, { ...threeCam, pos: [0.6, 1.2, 1.1], look: [-0.5, 0.75, -0.75], fov: 52 }], cutAt: ['w:oops+0.3'],
    sfx: [{ at: 0.05, name: 'cricket', gain: 0.5 }, { at: 'w:oops', name: 'wah', gain: 0.35 }],
    act(s, c) {
      const o = c.w('oops'), sink = smooth(seg(c.t, o, c.dur));
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [lerp(165, 95, sink), 25, 0], armR: [lerp(165, 95, sink), 25, 0], head: [8 - 10 * sink, yawTo(DL, FD - 6, MM) * 0.6, 0], auto: { blink: false } })
        .expr({ eyes: c.t > o ? 'wide' : 'happy', brows: c.t > o ? 'worried' : 'raised', mouth: c.t > o ? 'teeth' : 'grin', frost: 0.8, sweat: c.t > o, look: [-0.6, 0] });
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.4, 0.4] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 11 ─ Bean: "BUSTED!"
  { id: 'busted', line: 'L11', music: 'twist', pad: [0.05, 0.2],
    shots: [{ ...beanCam, dist: 0.74, yaw: 18, shake: 0.3 }],
    sfx: [{ at: 'w:busted', name: 'sting', gain: 0.55 }, { at: 'w:busted', name: 'boom', gain: 0.4 }],
    act(s, c) {
      const b = c.w('busted'), pt = backOut(seg(c.t, b - 0.15, b + 0.05)), hop = Math.abs(sin((c.t - b) * 10)) * 0.04 * (c.t > b && c.t < b + 0.35 ? 1 : 0);
      s.bean.at(BR[0], BR[1], FB - 12 * pt, hop).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 92, pt), lerp(30, 0, pt), 0], head: [10, yawTo(BR, FB, DL) * 0.8, 0], torso: [8 * pt, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'scream', look: [-0.6, 0] });
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [95, 25, 0], armR: [95, 25, 0], head: [-2, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', frost: 0.8, sweat: true });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 12 ─ fake sobbing into her hands, peeking through: "The ice cream MADE me do it!"
  { id: 'sob', line: 'L12', pad: [0.05, 0.2],
    shots: [{ ...dotCam, dist: 0.8, yaw: -14, pitch: 2 }, { ...dotCam, dist: 0.66, yaw: -26, pitch: 3 }], cutAt: ['w:made-0.1'],
    sfx: [{ at: 0.05, name: 'wah', gain: 0.4 }, { at: 'w:made', name: 'tick', gain: 0.35 }],
    act(s, c) {
      const m = c.w('made'), peek = smooth(seg(c.t, m - 0.2, m + 0.1)) * (1 - smooth(seg(c.t, m + 0.7, m + 1.0)));
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [lerp(140, 120, peek), lerp(-30, 10, peek), 0], armR: [140, -30, 0], head: [-8 + 14 * peek, 12 * peek, 6 * sin(c.T * 14) * (1 - peek)], torso: [8, 0, 0] })
        .expr({ eyes: peek > 0.5 ? 'half' : 'closed', brows: 'sad', mouth: 'wobble', frost: 0.7, look: [-0.7, -0.2] });
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.4] });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [-0.6, 0] });
    } },
  // 13 ─ Mom points: "Room. NOW."  Dottie trudges off, the bauble swinging.
  { id: 'room', line: 'L13', pad: [0.05, 0.7], cutAt: ['w:now-0.1'],
    shots: [{ on: 'mom', dist: 1.0, yaw: -34, pitch: 2, fov: 46 }, { ...threeCam, pos: [0.7, 1.35, 1.5], look: [-0.7, 0.6, -0.3] }],
    sfx: [{ at: 'w:room', name: 'tick', gain: 0.5 }, { at: 'w:now', name: 'sting', gain: 0.35 }, { at: -0.6, name: 'step', gain: 0.4 }, { at: -0.3, name: 'step', gain: 0.4 }],
    act(s, c) {
      const n = c.w('now'), pt = backOut(seg(c.t, n - 0.2, n)), go = seg(c.t, n + 0.15, c.dur + 0.4);
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 85, pt), lerp(30, -40, pt), 0], head: [-6, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.2, 0.4] });
      const P = mix2(DL, [-0.5, 0.55], easeIn(go)), f = go > 0 ? faceTo(DL, [-0.5, 0.55]) : FD;
      dot(s, P[0], P[1], f, c, 0.6).pose({ ...HUG, head: [-18, 0, 0], torso: [10, 0, 0], ...(go > 0 ? walk(c, 0.7, 9) : {}) }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', frost: 0.7 });
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 14 ─ Mom alone, sighs, picks up the lid: "At least there's ONE lick left..."  and licks it
  { id: 'lick', line: 'L14', music: 'sad', pad: [0.05, 0.45], cutAt: ['w:lick-0.1'],
    shots: [{ ...momCam, yaw: -40, dist: 1.1 }, { on: 'mom', dist: 1.0, yaw: -28, pitch: 6, fov: 46 }],
    sfx: [{ at: 'w:lick', name: 'slurp', gain: 0.6 }, { at: -0.3, name: 'slurp', gain: 0.4 }],
    act(s, c) {
      const l = c.w('lick'), up = smooth(seg(c.t, l - 0.5, l - 0.1)), lk = c.t > c.dur - 0.45 ? 1 : 0;
      const m = momAt(s, MM, FM - 10).pose({ armL: [-8, 30, 0], armR: [lerp(30, 118, up), lerp(10, -22, up), 0], head: [-4 + 10 * up, 0, 0], torso: [4, 0, 0] })
        .expr(c.t > l ? { eyes: 'closed', brows: 'raised', mouth: lk ? 'o' : 'smile', blush: 0.3 } : { eyes: 'half', brows: 'sad', mouth: 'flat', look: [0, 0.5] });
      holdLid(m, s, lerp(30, 100, up), 1 / 1.65);
      s.dottie.hide(); s.bean.hide();
    } },
  // 15 ─ "B-b-BRAIN FREEZE!"  hands on her head, frost spreads, an icicle grows on Mom's nose
  { id: 'freeze', line: 'L15', pad: [0.05, 0.25],
    shots: [{ on: 'mom', dist: 1.05, yaw: -24, pitch: 5, fov: 46, shake: 0.35 }, { on: 'mom', dist: 1.35, yaw: -44, pitch: 6, fov: 50, shake: 0.2 }], cutAt: ['w:freeze-0.05'],
    sfx: [{ at: 0.0, name: 'freeze', gain: 0.8 }, { at: 'w:freeze', name: 'shiver', gain: 0.6 }, { at: 'w:freeze', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const f = c.w('freeze'), hands = backOut(seg(c.t, 0.0, 0.25)), grow = easeOut(seg(c.t, 0.15, f + 0.1)), fr = smooth(seg(c.t, 0.0, 0.6));
      const m = s.mom; momAt(s, [MM[0] + shiver(c, 1.5), MM[1]], FM - 10).pose({ armL: [lerp(-8, 140, hands), lerp(30, 42, hands), 0], armR: [lerp(-8, 140, hands), lerp(30, 42, hands), 0], head: [6, 0, 5 * sin(c.T * 40)], torso: [-4, 0, 0], squash: 0.97, auto: { blink: false } })
        .expr({ eyes: 'squint', brows: 'worried', mouth: 'teeth', frost: fr });
      s.iceM.visible = grow > 0.01; s.iceM.scale.set(1, Math.max(0.01, grow), 1);
      const h = m.headPos();
      for (const p of s.frost) { const u = sat(c.t * 1.4 - p.h * 0.5); if (u <= 0) continue; p.m.visible = true; const a = p.a + c.T * 0.8; p.m.position.set(h.x + sin(a) * p.r, h.y - 0.1 + p.h * 0.35, h.z + cos(a) * p.r); p.m.scale.setScalar(sin(u * PI) + 0.3); }
      s.dottie.hide(); s.bean.hide();
    } },
  // 16 ─ Dottie leans back into the room, icicle and all: "Then why are YOU shivering?"  -> loops to Mom's scream in frame 1
  { id: 'peek', line: 'L16', music: 'finale', pad: [0.05, 0.35], cutAt: ['w:shivering-0.05'],
    shots: [{ on: 'dottie', dist: 0.95, yaw: -30, pitch: 0, fov: 44 }, { ...momCam, dist: 1.0, yaw: -32, shake: 0.2 }],
    sfx: [{ at: 'w:you', name: 'tick', gain: 0.4 }, { at: 'w:shivering', name: 'shiver', gain: 0.6 }],
    act(s, c) {
      s.dottie.at(PEEK[0], PEEK[1], faceTo(PEEK, MM) + 10).pose({ ...HIPS, head: [6, 0, 14], torso: [0, 0, 14] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', frost: 0.6, look: [0.3, 0] });
      momAt(s, [MM[0] + shiver(c, 1.5), MM[1]], FM - 10).pose({ ...HUG, head: [4, yawTo(MM, FM - 10, PEEK) * 0.8, 4 * sin(c.T * 40)], squash: 0.97, auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', frost: 1, look: [-0.4, 0] });
      s.iceM.visible = true; s.iceM.scale.setScalar(1);
      s.bean.hide();
    } },
];
