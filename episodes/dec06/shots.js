// dec06 — "When your sister draws on the WALL and blames you"  (dec02c recipe: toy family, the cozy room at night, ~44 s; NO Christmas tree)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Dottie scribbles a giant picture on the wall under the window, tosses the marker to Bean ("Here. CATCH!"), then blames him because he is
// holding it. Fake tears with a peek; Mom makes Bean scrub; Dottie gloats behind Mom's back. Trap: Mom praises the drawing ("the BEST drawing
// I've ever seen") and Dottie can't resist the credit ("Thank you! I worked SO hard on it!" ...Oops). The artist gets the sponge.
// Loop: scrubbing, Dottie spots the marker on the floor: "...one more." -> frame 1 (Dottie drawing, Bean: "Dottie, NO!").
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x, 180 = toward the back wall.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const WZ = -2.385;                                         // the back wall's surface (under the window)
const ART = { x: -0.05, y: 0.55, w: 1.1, h: 0.72 };          // the drawing on the wall: centre + size (m)
const DW = [0.28, -2.05];                                  // Dottie at the wall, drawing (frame 1 / the loop)
const DL = [-0.4, -1.78], BR = [0.3, -1.5];                // Dottie left, Bean right (in front of the drawing)
const MM = [-1.02, -1.08];                                 // Mom, front-left of the kids
const BW = [0.18, -2.08];                                  // Bean scrubbing at the wall
const MW = [-0.78, -1.3];                                  // Mom watching him scrub
const DB = [-0.98, -0.5];                                 // Dottie behind Mom's back
const DOOR = [-1.9, 0.2];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;
const FM = faceTo(MM, [0, -1.65]);
const FMW = faceTo(MW, [ART.x, WZ]);                         // Mom looking at the drawing
const FDB = 20;
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };

// ---- shared camera setups
const twoCam = { pos: [-0.05, 1.0, 0.55], look: [-0.05, 0.62, -1.9], fov: 56, focus: 'dottie' };
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.15, yaw: -34, pitch: 4, fov: 46 };
const threeCam = { pos: [0.85, 1.3, 0.5], look: [-0.5, 0.75, -1.6], fov: 60, focus: 'dottie' };
const wallSide = { pos: [-0.58, 0.98, -1.18], look: [0.2, 0.6, -2.3], fov: 52, focus: [0.28, 0.65, -2.05] };   // from the left: Dottie at the right end of the drawing, turned to us
const spotCam = { pos: [-0.2, 1.02, 0.5], look: [-0.95, 0.74, -0.65], fov: 56, focus: 'dottie' };   // Dottie at the wall, drawing visible
const artCam = { pos: [ART.x - 0.2, 0.64, -1.2], look: [ART.x - 0.12, 0.55, WZ], fov: 50, focus: [ART.x, 0.55, WZ], dolly: [0, 0, -0.06] };
const scrubCam = { pos: [-0.3, 1.15, 0.45], look: [-0.55, 0.64, -1.6], fov: 60, focus: 'dottie' };

// ---- the drawing (canvas -> plane on the wall)
const PX = 1024, PY = Math.round(PX * ART.h / ART.w);
const RB = { cx: 770, cy: 330, r: [212, 194, 176, 158, 140], purple: 122 };   // rainbow (canvas px); the purple band is drawn live with dots
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function drawArt(c) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  const jit = (i, a = 4) => (rnd(i) - 0.5) * a;
  const line = (pts, col, w = 14) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x + jit(i * 3 + x), y + jit(i * 7 + y)) : c.moveTo(x, y)); c.stroke(); };
  const circ = (x, y, r, col, w = 14, fill = null) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  // sun with a face + rays
  circ(150, 150, 78, '#f0b400', 16, '#ffd84a');
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; line([[150 + cos(a) * 100, 150 + sin(a) * 100], [150 + cos(a) * 140, 150 + sin(a) * 140]], '#f0b400', 13); }
  circ(125, 135, 7, '#222', 8, '#222'); circ(175, 135, 7, '#222', 8, '#222');
  c.strokeStyle = '#222'; c.lineWidth = 8; c.beginPath(); c.arc(150, 160, 30, 0.2 * PI, 0.8 * PI); c.stroke();
  // rainbow (5 bands; purple comes live)
  ['#e8322f', '#ff8a1f', '#ffd21f', '#33b54a', '#2f7fe8'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 17; c.beginPath(); c.arc(RB.cx, RB.cy, RB.r[i], PI, 2 * PI); c.stroke(); });
  // house
  line([[330, 600], [330, 420], [560, 420], [560, 600], [330, 600]], '#d12b2b', 15);
  line([[305, 430], [445, 300], [585, 430]], '#7a3b12', 16);
  line([[420, 600], [420, 510], [475, 510], [475, 600]], '#7a3b12', 12);
  line([[360, 450], [405, 450], [405, 490], [360, 490], [360, 450]], '#2f7fe8', 10);
  line([[500, 450], [540, 450], [540, 490], [500, 490], [500, 450]], '#2f7fe8', 10);
  // grass
  const g = []; for (let x = 20; x < 1010; x += 22) g.push([x, 640 - (x / 22 % 2 ? 22 : 0)]); line(g, '#33b54a', 12);
  // a princess with a crown (big) ... and a tiny stinky stick-Bean
  circ(690, 470, 42, '#ff5fa2', 12, '#ffd9b8');
  line([[650, 432], [662, 395], [680, 422], [690, 388], [702, 422], [720, 395], [732, 432]], '#f0b400', 11);
  line([[690, 512], [640, 625], [740, 625], [690, 512]], '#ff5fa2', 14);
  line([[655, 560], [610, 530]], '#ff5fa2', 11); line([[725, 560], [770, 530]], '#ff5fa2', 11);
  circ(676, 465, 5, '#222', 6, '#222'); circ(704, 465, 5, '#222', 6, '#222');
  circ(880, 560, 16, '#555', 8);
  line([[880, 576], [880, 610]], '#555', 8); line([[880, 610], [868, 632]], '#555', 7); line([[880, 610], [892, 632]], '#555', 7); line([[880, 588], [862, 600]], '#555', 7); line([[880, 588], [898, 600]], '#555', 7);
  for (const dx of [-30, 0, 30]) line([[880 + dx, 530], [886 + dx, 515], [876 + dx, 502], [884 + dx, 488]], '#7fbf3f', 6);
  // hearts + scribbles
  const heart = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s * 0.3); c.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s * 0.3); c.bezierCurveTo(x - s / 2, y + s * 0.6, x, y + s * 0.8, x, y + s); c.bezierCurveTo(x, y + s * 0.8, x + s / 2, y + s * 0.6, x + s / 2, y + s * 0.3); c.bezierCurveTo(x + s / 2, y, x, y, x, y + s * 0.3); c.fill(); };
  heart(270, 230, 50, '#ff5fa2'); heart(960, 200, 40, '#e8322f'); heart(600, 220, 34, '#9b4de0');
  line([[40, 330], [80, 300], [60, 360], [110, 320], [90, 390], [140, 350]], '#9b4de0', 9);
}
const artXY = (u, v) => [ART.x - ART.w / 2 + u / PX * ART.w, ART.y + ART.h / 2 - v / PY * ART.h];
const NDOT = 46;
const dotAt = k => { const a = PI + k / (NDOT - 1) * PI; return artXY(RB.cx + cos(a) * RB.purple, RB.cy + sin(a) * RB.purple); };

function marker(s, col) {
  const g = s.prim('group', []);
  s.prim('cyl', [0.013, 0.013, 0.1], { color: '#f4f4f4', rough: 0.4, parent: g });
  s.prim('cyl', [0.0135, 0.0135, 0.035], { color: col, rough: 0.35, parent: g, pos: [0, 0.045, 0] });          // cap end
  s.prim('cyl', [0.013, 0.004, 0.022], { color: col, rough: 0.5, parent: g, pos: [0, -0.061, 0] });           // tip
  s.prim('box', [0.016, 0.03, 0.002], { color: col, rough: 0.5, parent: g, pos: [0, 0, 0.013] });             // label stripe
  return g;
}
const INK = '#9b4de0';
export function setup(s) {
  // ---- the drawing on the wall
  s.art = s.prim('group', [], { pos: [ART.x, ART.y, WZ] });
  s.artMesh = s.label(s.art, [], { w: ART.w, h: ART.h, px: PX, draw: drawArt });
  s.dots = [];
  for (let k = 0; k < NDOT; k++) { const [x, y] = dotAt(k); s.dots.push(s.prim('box', [0.026, 0.026, 0.002], { color: INK, rough: 0.6, pos: [x, y, WZ + 0.002], rot: [0, 0, k * 0.4], cast: false })); }
  // soapy smears + bubbles (the scrub at the end)
  s.soap = [];
  for (let i = 0; i < 9; i++) { const m = s.prim('cyl', [0.05 + 0.03 * rnd(i), 0.05 + 0.03 * rnd(i), 0.002], { color: '#ffffff', rough: 0.3, pos: [ART.x - 0.35 + 0.12 * i + 0.03 * rnd(i + 5), 0.42 + 0.18 * rnd(i + 9), WZ + 0.004], rot: [PI / 2, 0, 0], cast: false }); m.material.transparent = true; m.material.opacity = 0.75; m.material.depthWrite = false; s.soap.push(m); }
  s.bubbles = [];
  for (let i = 0; i < 12; i++) { const m = s.prim('sphere', [0.012 + 0.012 * rnd(i + 30)], { color: '#e9f6ff', rough: 0.1, metal: 0.2, cast: false }); m.material.transparent = true; m.material.opacity = 0.7; s.bubbles.push({ m, a: rnd(i + 40) * 2 * PI, v: 0.15 + 0.15 * rnd(i + 50), ph: rnd(i + 60) }); }
  // markers: in a hand, flying (the toss), lying on the floor
  s.marker = marker(s, INK); s.scene.remove(s.marker);
  s.markerFly = marker(s, INK);
  s.markerFloor = marker(s, INK);
  // the sponge
  s.sponge = s.prim('group', []); s.scene.remove(s.sponge);
  s.prim('box', [0.1, 0.045, 0.065], { color: '#ffd23a', rough: 0.9, parent: s.sponge });
  s.prim('box', [0.1, 0.016, 0.065], { color: '#33b54a', rough: 0.7, parent: s.sponge, pos: [0, 0.03, 0] });
  // fake-tear drops and sparkles for Dottie's moment of glory
  s.tears = [0, 1].map(() => s.prim('sphere', [0.014], { color: '#8fd3ff', emissive: '#5fb8ff', ei: 0.6, rough: 0.1, cast: false }));
  s.glory = [];
  for (let i = 0; i < 14; i++) { const col = i % 2 ? '#ffe36a' : '#ffffff'; s.glory.push({ m: s.prim('sphere', [0.011], { color: col, emissive: col, ei: 2.2, cast: false }), a: rnd(i + 70) * 2 * PI, r: 0.18 + 0.12 * rnd(i + 80), ph: rnd(i + 90) * 2 * PI }); }
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'relax', 'catch', 'what', 'blame', 'threw', 'sob', 'scrub', 'spot', 'wait', 'best', 'thanks', 'oops', 'busted', 'artist', 'onemore'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(n); if (o) o.visible = false; }
  s.setClock('5:40'); s.setLights(1); s.setDoor(i >= I.what ? 1 : 0);
  s.marker.visible = s.sponge.visible = false;
  s.markerFly.visible = false;
  s.markerFloor.visible = i >= I.scrub && c.id !== 'onemore';
  s.markerFloor.position.set(0.02, 0.013, -1.92); s.markerFloor.rotation.set(0, 0.6, PI / 2);
  // the purple band: drawn live in the hook, complete afterwards
  const n = c.id === 'hook' ? Math.round(NDOT * sat(c.t / 2.2)) : NDOT;
  s.dots.forEach((d, k) => { d.visible = k < n; });
  for (const m of s.soap) m.visible = false;
  for (const b of s.bubbles) b.m.visible = false;
  for (const t of s.tears) t.visible = false;
  for (const g of s.glory) g.m.visible = false;
}
// held props: k = 1 / character scale
function holdMarker(ch, s, k, hand = 'R') { ch.hold('marker', s.marker, true, hand); s.marker.position.set(0, -0.46, 0.03); s.marker.rotation.set(PI, 0, 0); s.marker.scale.setScalar(k); return ch; }
function holdSponge(ch, s, k, hand = 'R') { ch.hold('sponge', s.sponge, true, hand); s.sponge.position.set(0, -0.47, 0.04); s.sponge.rotation.set(PI / 2, 0, 0); s.sponge.scale.setScalar(k); return ch; }
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
function headPt(ch, fwd = 0.1, up = 0.0, side = 0) { const h = ch.headPos(), f = ch.facing(); return [h.x + sin(f) * fwd + cos(f) * side, h.y + up, h.z + cos(f) * fwd - sin(f) * side]; }
const drawArm = (c, k = 1) => ({ armR: [lerp(-8, 96 + 16 * sin(c.T * 7), k), lerp(30, -6 + 10 * cos(c.T * 7), k), 0] });
function bubbles(s, c, cx, cy) { for (const b of s.bubbles) { const u = (c.T * b.v + b.ph) % 1; b.m.visible = true; b.m.position.set(cx + sin(b.a) * 0.16 + 0.03 * sin(c.T * 3 + b.a), cy + u * 0.35, WZ + 0.05 + 0.08 * cos(b.a)); b.m.scale.setScalar(1 - 0.4 * u); } }

export const beats = [
  // 1 ─ HOOK: Dottie scribbling the last rainbow band on the wall; Bean: "Dottie, NO! Not on the WALL!"
  { id: 'hook', line: 'L01', music: 'play', pad: [0.07, 0.2], cutAt: ['w:not-0.05'],
    shots: [wallSide, { ...beanCam, dist: 0.8, yaw: 12 }],
    sfx: [{ at: 0.0, name: 'scratch', gain: 0.6 }, { at: 0.55, name: 'scratch', gain: 0.5 }, { at: 1.1, name: 'scratch', gain: 0.5 }, { at: 'w:wall', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const d = s.dottie.at(DW[0], DW[1], 180).pose({ armL: [-8, 30, 0], ...drawArm(c), head: [4, 55, 0], torso: [6, 15, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      holdMarker(d, s, 1 / 1.12);
      const pt = backOut(seg(c.t, c.w('dottie') - 0.1, c.w('dottie') + 0.1));
      s.bean.at(0.62, -1.15, FB - 12).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 92, pt), lerp(30, 4, pt), 0], head: [8, yawTo([0.62, -1.15], FB - 12, DW) * 0.8, 0], torso: [8 * pt, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [-0.6, 0] });
      s.mom.hide();
    } },
  // 2 ─ Dottie turns, smug, waving the marker: "Relax. It's ART."
  { id: 'relax', line: 'L02', pad: [0.05, 0.15], cutAt: ['w:its-0.05'],
    shots: [{ pos: [-0.05, 0.85, -0.85], look: [-0.4, 0.7, -1.78], fov: 46, focus: 'dottie' }, twoCam],
    sfx: [{ at: 'w:art', name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      const turn = smooth(seg(c.t, 0.0, 0.12)), P = mix2(DW, DL, turn), wave = sin(c.T * 6) * 18;
      const d = s.dottie.at(P[0], P[1], lerp(180, FD + 360, turn) % 360).pose({ armL: [-8, 30, 0], armR: [70 + wave * 0.4, 10 + wave, 0], head: [6, yawTo(DL, FD, BR) * 0.5, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0] });
      holdMarker(d, s, 1 / 1.12);
      s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [-0.6, 0] });
      s.mom.hide();
    } },
  // 3 ─ "Here. CATCH!" — she tosses the marker, Bean catches it on reflex
  { id: 'catch', line: 'L03', pad: [0.05, 0.45],
    shots: [twoCam],
    sfx: [{ at: 'w:catch', name: 'whoosh', gain: 0.7 }, { at: 'w:catch+0.5', name: 'pop', gain: 0.6 }],
    act(s, c) {
      const t0 = c.w('catch'), u = seg(c.t, t0, t0 + 0.5), thrown = c.t > t0, caught = c.t > t0 + 0.5;
      const sw = backOut(seg(c.t, t0 - 0.25, t0));
      const d = s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 30, 0], armR: [lerp(40, 120, sw) - 60 * sat((c.t - t0) / 0.3), 10, 0], head: [6, yawTo(DL, FD, BR) * 0.6, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0.5, 0] });
      if (!thrown) holdMarker(d, s, 1 / 1.12);
      const grab = smooth(seg(c.t, t0 + 0.3, t0 + 0.5));
      const b = s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 70, grab), lerp(30, 10, grab), 0], head: [8 - 6 * grab, yawTo(BR, FB, DL) * 0.8, 0] }).expr(caught ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [0, -0.5] } : { eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.5, 0] });
      if (caught) holdMarker(b, s, 1);
      if (thrown && !caught) {
        const A = headPt(s.dottie, 0.16, 0.05, -0.12), B = headPt(s.bean, 0.18, -0.12, -0.1), e = easeInOut(u);
        s.markerFly.visible = true; s.markerFly.position.set(lerp(A[0], B[0], e), lerp(A[1], B[1], e) + 0.25 * sin(u * PI), lerp(A[2], B[2], e)); s.markerFly.rotation.set(u * 14, u * 3, u * 9);
      }
      s.mom.hide();
    } },
  // 4 ─ Mom in the doorway light: "What is THAT?!"  (Bean frozen with the marker in his hand)
  { id: 'what', line: 'L04', music: 'stop', pad: [0.05, 0.25], cutAt: ['w:that-0.1'],
    shots: [{ ...momCam, dist: 1.05, yaw: -26, pitch: 5 }, threeCam],
    sfx: [{ at: 0.0, name: 'doorslam', gain: 0.4 }, { at: 0.1, name: 'step', gain: 0.4 }, { at: 0.35, name: 'step', gain: 0.4 }, { at: 'w:that', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const go = 1, P = MM, pt = backOut(seg(c.t, c.w('that') - 0.2, c.w('that')));
      momAt(s, P, go < 1 ? faceTo(DOOR, MM) * (1 - go) + FM * go : FM).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 90, pt), lerp(30, -10, pt), 0], head: [-6, yawTo(MM, FM, [ART.x, WZ]) * 0.5, 0], torso: [4, 0, 0], ...(go < 1 ? walk(c, 0.8, 10) : {}) })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'scream', look: [0.3, 0.3] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [6, yawTo(DL, FD, MM) * 0.7, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.6, -0.2] });
      const b = s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [70, 10, 0], head: [6, yawTo(BR, FB, MM) * 0.6, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.6, -0.2] });
      holdMarker(b, s, 1);
    } },
  // 5 ─ Dottie, instantly: "Bean did it! He's HOLDING the marker!"  -> Bean looks at the marker in his own hand
  { id: 'blame', line: 'L05', music: 'blame', pad: [0.05, 0.2], cutAt: ['w:holding-0.1'],
    shots: [{ ...dotCam, dist: 0.8, yaw: -16 }, { ...beanCam, dist: 0.7, yaw: 16, pitch: -2 }],
    sfx: [{ at: 'w:bean', name: 'pop', gain: 0.6 }, { at: 'w:holding', name: 'ding', gain: 0.5 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.2)), h = c.w('holding');
      s.dottie.at(DL[0], DL[1], FD + 8 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 86, pt), lerp(30, 4, pt), 0], head: [10, 0, 0], torso: [4 * pt, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'grin', look: [0.5, 0] });
      const lookDown = smooth(seg(c.t, h - 0.2, h + 0.1));
      const b = s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [lerp(70, 88, lookDown), 10, 0], head: [lerp(6, 22, lookDown), 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [lookDown > 0.5 ? 0.3 : -0.5, lookDown > 0.5 ? -0.6 : 0] });
      holdMarker(b, s, 1);
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 6 ─ Bean: "She THREW it at me!"
  { id: 'threw', line: 'L06', pad: [0.05, 0.15],
    shots: [beanCam],
    sfx: [{ at: 'w:threw', name: 'boing', gain: 0.5 }],
    act(s, c) {
      const a = c.w('threw'), pt = backOut(seg(c.t, a - 0.15, a + 0.05)), hop = Math.abs(sin((c.t - a) * 11)) * 0.035 * (c.t > a && c.t < a + 0.45 ? 1 : 0);
      const b = s.bean.at(BR[0], BR[1], FB, hop).pose({ armL: [lerp(-8, 88, pt), lerp(30, 2, pt), 0], armR: [lerp(70, 140, pt), 20, 0], head: [8, yawTo(BR, FB, MM) * 0.5, 0], torso: [-4 * pt, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.5, -0.2] });
      holdMarker(b, s, 1);
      s.dottie.at(DL[0], DL[1], FD + 8).pose({ ...HIPS, head: [10, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 7 ─ fake tears with a peek: "I tried to STOP him, Mom!"
  { id: 'sob', line: 'L07', pad: [0.05, 0.2], cutAt: ['w:stop-0.05'],
    shots: [{ ...dotCam, dist: 0.72, yaw: -14, pitch: 2 }, { ...threeCam, pos: [0.65, 1.25, 0.35] }],
    sfx: [{ at: 0.05, name: 'wah', gain: 0.35 }],
    act(s, c) {
      const ii = c.w('i'), st = c.w('stop'), sob = sin(c.t * 15) * (c.t < ii ? 1 : 0.4), peek = c.t > st + 0.25 && c.t < st + 0.9 ? 1 : 0;
      s.dottie.at(DL[0], DL[1], FD - 18).pose({ armL: [112 + sob * 4, 26, 0], armR: [112 - sob * 4, 26 - 22 * peek, 0], head: [-8 + sob * 3, yawTo(DL, FD - 18, MM) * 0.5, 0], torso: [8, 0, sob * 1.5], lift: Math.max(0, sob) * 0.01 })
        .expr(peek ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.6, 0] } : { eyes: 'closed', brows: 'sad', mouth: 'wobble' });
      const b = s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [70, 10, 0], head: [8, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o', look: [-0.6, 0] });
      holdMarker(b, s, 1);
      momAt(s, MM, FM).pose({ ...HIPS, head: [-8, yawTo(MM, FM, DL) * 0.7, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', look: [0.4, 0.3] });
      if (!peek) { const h = s.dottie.headPos(), f = s.dottie.facing(); s.tears.forEach((t, k) => { const u = (c.t * 1.6 + k * 0.5) % 1, side = k ? 0.06 : -0.06; t.visible = true; t.position.set(h.x + sin(f) * 0.1 + cos(f) * side, h.y - 0.01 - 0.12 * u, h.z + cos(f) * 0.1 - sin(f) * side); }); }
    } },
  // 8 ─ Mom: "Bean. Scrub it off. NOW."  (she hands him the sponge; he trudges to the wall)
  { id: 'scrub', line: 'L08', pad: [0.05, 0.5], cutAt: ['w:scrub+0.1', 'w:now'],
    shots: [{ ...momCam, dist: 1.05, yaw: -30 }, { ...beanCam, dist: 0.8, yaw: 18 }, twoCam],
    sfx: [{ at: 'w:bean', name: 'tick', gain: 0.5 }, { at: 'w:now', name: 'sting', gain: 0.35 }, { at: 'w:now', name: 'wah', gain: 0.5 }, { at: -0.45, name: 'step', gain: 0.4 }, { at: -0.2, name: 'step', gain: 0.4 }],
    act(s, c) {
      const sc = c.w('scrub'), n = c.w('now'), give = smooth(seg(c.t, sc - 0.3, sc + 0.1)), go = seg(c.t, n + 0.1, c.dur + 0.3);
      const m = momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, give) * (c.t < n ? 1 : 1 - smooth(seg(c.t, n, n + 0.3))), lerp(30, 0, give), 0], head: [-10, yawTo(MM, FM, BR) * 0.6, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
      if (c.t < sc + 0.6) holdSponge(m, s, 1 / 1.65);
      const P = mix2(BR, BW, easeIn(go)), f = go > 0 ? faceTo(BR, BW) : FB;
      const b = s.bean.at(P[0], P[1], f).pose({ armL: [-8, 20, 0], armR: [-8, 20, 0], head: [-16, 0, 0], torso: [8, 0, 0], ...(go > 0 ? walk(c, 0.7, 9) : {}) }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
      if (c.t >= sc + 0.6) holdSponge(b, s, 1);
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ ...HIPS, head: [6, yawTo(DL, FD - 10, MM) * 0.6, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [-0.3, 0] });
    } },
  // 9 ─ Bean scrubbing; behind Mom's back Dottie whispers to us: "Missed a spot."
  { id: 'spot', line: 'L09', pad: [0.05, 0.3],
    shots: [spotCam],
    sfx: [{ at: 0.0, name: 'squish', gain: 0.4 }, { at: 0.45, name: 'squish', gain: 0.4 }, { at: 0.9, name: 'squish', gain: 0.4 }, { at: 'w:spot', name: 'tick', gain: 0.4 }],
    act(s, c) {
      const b = s.bean.at(BW[0], BW[1], 180).pose({ armL: [-8, 30, 0], armR: [96 + 12 * sin(c.T * 14), 4 + 14 * cos(c.T * 14), 0], head: [0, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
      holdSponge(b, s, 1);
      momAt(s, MW, FMW).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [-6, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown' });
      s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [-8, 30, 0], armR: [70, -40, 0], head: [6, 8, 6], torso: [0, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'whisper', look: [0.2, 0] });
      bubbles(s, c, BW[0] - 0.05, 0.55);
    } },
  // 10 ─ Mom stops. Tilts her head at the drawing: "Hm. ...Wait."  (music stops, Bean freezes mid-scrub)
  { id: 'wait', line: 'L10', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:wait-0.1'],
    shots: [{ on: 'mom', dist: 1.1, yaw: -55, pitch: 2, fov: 46 }, artCam],
    sfx: [{ at: 'w:hm', name: 'tick', gain: 0.5 }, { at: 'w:wait', name: 'sting', gain: 0.35 }, { at: -0.4, name: 'cricket', gain: 0.4 }],
    act(s, c) {
      const tilt = smooth(seg(c.t, 0.1, 0.7));
      momAt(s, MW, FMW).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [-4, 0, 14 * tilt], torso: [4, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0, 0.3] });
      const b = s.bean.at(BW[0], BW[1], 180).pose({ armL: [-8, 30, 0], armR: [100, 6, 0], head: [0, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat' });
      holdSponge(b, s, 1);
      s.dottie.at(DB[0], DB[1], FDB).pose({ ...HIPS, head: [6, yawTo(DB, FDB, MW) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.3, 0] });
    } },
  // 11 ─ Mom turns to the room, hand on her heart: "Honestly? This is the BEST drawing I've ever seen."  -> Dottie lights up
  { id: 'best', line: 'L11', music: 'twist', pad: [0.05, 0.2], cutAt: ['w:best-0.1', 'w:ever-0.1'],
    shots: [{ ...momCam, dist: 1.1, yaw: -22 }, { ...dotCam, on: 'dottie', dist: 0.75, yaw: -6, pitch: 2 }, { ...momCam, dist: 0.95, yaw: -12 }],
    sfx: [{ at: 'w:honestly', name: 'shimmer', gain: 0.4 }, { at: 'w:best', name: 'sparkle', gain: 0.7 }],
    act(s, c) {
      const turn = 1, f = FMW - 120, bst = c.w('best'), glow = smooth(seg(c.t, bst - 0.1, bst + 0.4));
      momAt(s, MW, f).pose({ armL: [lerp(-8, 70, turn), lerp(30, -40, turn), 0], armR: [lerp(-8, 30, turn), lerp(30, 40, turn), 0], head: [-8, 0, 6 * sin(c.t * 2)], torso: [-4, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [0.3, 0.3] });
      const b = s.bean.at(BW[0], BW[1], lerp(180, 200, turn)).pose({ armL: [-8, 30, 0], armR: [60, 10, 0], head: [0, 0, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
      holdSponge(b, s, 1);
      s.dottie.at(DB[0], DB[1], FDB - 10 * glow).pose({ armL: [-8, lerp(30, 10, glow), 0], armR: [-8, lerp(30, 10, glow), 0], head: [6 - 8 * glow, yawTo(DB, FDB, MW) * 0.4, 0], torso: [-6 * glow, 0, 0], squash: 1 + 0.03 * glow }).expr({ eyes: glow > 0.5 ? 'happy' : 'open', brows: 'raised', mouth: glow > 0.5 ? 'grin' : 'o', blush: 0.6 * glow });
      if (glow > 0) { const h = s.dottie.headPos(); for (const g of s.glory) { g.m.visible = true; const a = g.a + c.T * 1.5; g.m.position.set(h.x + cos(a) * g.r, h.y + 0.05 + 0.1 * sin(a * 2 + g.ph), h.z + sin(a) * g.r); g.m.scale.setScalar(glow * (0.6 + 0.4 * sin(c.T * 8 + g.ph))); } }
    } },
  // 12 ─ Dottie, arms up, takes a bow: "Thank you! I worked SO hard on it!"
  { id: 'thanks', line: 'L12', pad: [0.05, 0.15], cutAt: ['w:worked-0.1'],
    shots: [{ ...dotCam, dist: 0.8, yaw: -10, pitch: 2 }, spotCam],
    sfx: [{ at: 'w:thank', name: 'kaching', gain: 0.5 }, { at: 'w:so', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const up = backOut(seg(c.t, 0.0, 0.3)), bow = smooth(seg(c.t, c.w('so') - 0.1, c.w('so') + 0.3)) * (1 - smooth(seg(c.t, c.w('it') + 0.1, c.dur)));
      s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [lerp(-8, 150, up), 30, 0], armR: [lerp(-8, 150, up), 30, 0], head: [6 + 20 * bow, 0, 8 * sin(c.t * 4)], torso: [30 * bow, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
      for (const g of s.glory) { const h = s.dottie.headPos(); g.m.visible = true; const a = g.a + c.T * 1.5; g.m.position.set(h.x + cos(a) * g.r, h.y + 0.05 + 0.1 * sin(a * 2 + g.ph), h.z + sin(a) * g.r); g.m.scale.setScalar(0.6 + 0.4 * sin(c.T * 8 + g.ph)); }
      momAt(s, MW, FMW - 120).pose({ ...HIPS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0.3] });
      const b = s.bean.at(BW[0], BW[1], 200).pose({ armL: [-8, 30, 0], armR: [40, 10, 0], head: [0, 0, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
      holdSponge(b, s, 1);
    } },
  // 13 ─ freeze. "...Oops."  (sparkles gone, push-in on her face)
  { id: 'oops', line: 'L13', music: 'stop', pad: [0.3, 0.35],
    shots: [{ ...dotCam, dist: 0.6, yaw: -6, pitch: 3, dolly: [0, 0, -0.05] }],
    sfx: [{ at: 0.0, name: 'freeze', gain: 0.5 }, { at: 'w:oops', name: 'tick', gain: 0.5 }],
    act(s, c) {
      s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [150, 30, 0], armR: [150, 30, 0], head: [6, 0, 0], torso: [0, 0, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', blush: 0.2, sweat: true, look: [0.4, 0.1] });
      momAt(s, MW, FMW - 120).pose({ ...HIPS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk' });
      const b = s.bean.at(BW[0], BW[1], 200).pose({ armL: [-8, 30, 0], armR: [40, 10, 0], head: [0, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat' });
      holdSponge(b, s, 1);
    } },
  // 14 ─ Bean spins round, points: "BUSTED!"
  { id: 'busted', line: 'L14', music: 'blame', pad: [0.05, 0.25],
    shots: [{ ...beanCam, dist: 0.78, yaw: 14 }],
    sfx: [{ at: 'w:busted', name: 'ding', gain: 0.7 }, { at: 'w:busted', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const turn = 1, pt = backOut(seg(c.t, 0.05, 0.25)), f = lerp(200, 330, turn) % 360, hop = Math.abs(sin(c.t * 10)) * 0.03 * (c.t < 0.6 ? 1 : 0);
      const b = s.bean.at(BW[0], BW[1] + 0.25, f, hop).pose({ armL: [lerp(-8, 92, pt), lerp(30, 0, pt), 0], armR: [20, 30, 0], head: [6, yawTo([BW[0], BW[1] + 0.25], f, DB) * 0.6, 0], torso: [-6 * pt, 0, 0] }).expr({ eyes: 'happy', brows: 'angry', mouth: 'scream', look: [-0.5, 0] });
      holdSponge(b, s, 1);
      s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [10, 0, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'teeth', sweat: true });
      momAt(s, MW, FMW - 120).pose({ ...HIPS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk' });
    } },
  // 15 ─ Mom, sweetly, takes the sponge and holds it out to Dottie: "Great. Then the ARTIST can clean it."
  { id: 'artist', line: 'L15', pad: [0.05, 0.4], cutAt: ['w:artist-0.1'],
    shots: [{ ...momCam, dist: 1.05, yaw: 40 }, { ...dotCam, dist: 0.85, yaw: -24 }],
    sfx: [{ at: 'w:great', name: 'tick', gain: 0.4 }, { at: 'w:artist', name: 'squish', gain: 0.6 }, { at: -0.3, name: 'wah', gain: 0.5 }],
    act(s, c) {
      const fT = faceTo(MW, DB), off = smooth(seg(c.t, c.w('then') - 0.2, c.w('artist')));
      const m = momAt(s, MW, fT).pose({ armL: [-8, 30, 0], armR: [lerp(30, 80, off), lerp(10, 0, off), 0], head: [-14, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [0.2, 0.4] });
      holdSponge(m, s, 1 / 1.65);
      s.dottie.at(DB[0], DB[1], FDB).pose({ armL: [-8, 20, 0], armR: [-8, 20, 0], head: [-6, yawTo(DB, FDB, MW) * 0.7, 0], torso: [6, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', look: [0, 0.3] });
      s.bean.at(BW[0], BW[1] + 0.25, 330).pose({ ...HIPS, head: [6, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 16 ─ Dottie scrubbing (soap everywhere)... spots the marker on the floor, grins at us: "...one more."  -> frame 1
  { id: 'onemore', line: 'L16', music: 'finale', pad: [0.35, 0.4],
    shots: [wallSide],
    sfx: [{ at: 0.0, name: 'squish', gain: 0.4 }, { at: 0.3, name: 'squish', gain: 0.35 }, { at: 'w:one-0.2', name: 'ding', gain: 0.5 }, { at: -0.25, name: 'click', gain: 0.6 }],
    act(s, c) {
      const one = c.w('one'), pick = smooth(seg(c.t, one - 0.35, one - 0.05)), look = smooth(seg(c.t, 0.15, 0.35));
      const d = s.dottie.at(DW[0], DW[1], lerp(180, 120, look * (1 - pick) + 0.3 * pick)).pose({ armL: [-8, 30, 0], armR: pick > 0.5 ? [80, 10, 0] : [96 + 12 * sin(c.T * 14) * (1 - look), 4 + 14 * cos(c.T * 14) * (1 - look), 0], head: [lerp(0, 20, look * (1 - pick)), lerp(0, 50, look), 0], torso: [lerp(4, 18, pick * (1 - pick) * 4), 0, 0] })
        .expr(pick > 0.5 ? { eyes: 'half', brows: 'raised', mouth: 'grin', look: [0.6, 0] } : { eyes: look > 0.5 ? 'wide' : 'sad', brows: look > 0.5 ? 'raised' : 'sad', mouth: look > 0.5 ? 'o' : 'frown', look: [0.5, -0.5 * look] });
      if (pick > 0.5) holdMarker(d, s, 1 / 1.12); else { holdSponge(d, s, 1 / 1.12); s.markerFloor.visible = true; }
      for (const m of s.soap) m.visible = true;
      bubbles(s, c, DW[0] + 0.05, 0.5);
      s.bean.hide(); s.mom.hide();
    } },
];
