// DEC 02 — "When your sister finds the advent calendar FIRST"  (EP01 recipe: toy characters, the cozy room at night, ~40 s, Mom catches them)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music, cutAt:[beat-local cut times] }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s), w('word', nth) -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
// New in this episode (all code-built in setup()): a house-shaped advent calendar on the table with 23 hinged doors and a locked golden door 24,
// foil wrappers, a bending spoon, a padlock with a MOM tag, a key, a gold-foil chocolate Santa, chocolate smears on faces (face.js `choc`).
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const CAL = [0.3, 0.42, -0.72], W = 0.66, H = 0.78, PITCH = 0.105;  // the calendar stands on the low table
const D24 = { x: -0.12, y: 0.185, w: 0.24 };                        // door 24: hinge (calendar space) and size
const LOCK = [0.205, -0.005, 0.03];                                 // the padlock, in door-24 space
const TREE = [-0.25, -1.9];
const D0 = [0.12, 0.98], B0 = [0.52, 1.14];                         // the kids in front of the calendar
const AT = [0.3, -0.3];                                             // Bean right at the calendar
const M1 = [-1.5, 1.05], M2 = [-0.66, 0.72], M3 = [-0.06, -0.38];   // Mom in the doorway / next to the kids / at the lock
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const CXZ = [CAL[0], CAL[2]], FD = faceTo(D0, CXZ), FB = faceTo(B0, CXZ), FM = faceTo(M2, CXZ);
const DW = [CAL[0], CAL[1] + D24.y, CAL[2] + 0.04];                 // door 24 centre in the world
const LW = [CAL[0] + D24.x + LOCK[0], CAL[1] + D24.y + LOCK[1], CAL[2] + 0.036 + LOCK[2]];   // the padlock in the world

// ---- shared camera setups
const calCU = { pos: [0.3, 0.98, 0.52], look: [0.3, 0.92, -0.69], fov: 60, focus: [0.3, 0.9, -0.69], dolly: [0, -0.01, -0.09] };   // the whole calendar
const doorCU = { pos: [0.3, 0.68, -0.04], look: DW, fov: 40, focus: DW, dolly: [0, 0, -0.06] };                                       // door 24 fills the frame
const biteCU = { pos: [0.13, 0.78, -0.33], look: [0.2, 0.71, -0.68], fov: 34, focus: [0.2, 0.71, -0.68], dolly: [0.01, -0.01, -0.07] };
const spoonCU = { pos: [0.4, 0.66, -0.1], look: [0.34, 0.585, -0.68], fov: 42, focus: DW, dolly: [0, 0, -0.04] };
const lockCU = { pos: [0.5, 0.63, -0.3], look: [LW[0], LW[1] - 0.03, LW[2]], fov: 34, focus: LW, dolly: [-0.01, 0, -0.03] };
const keyCU = { pos: [0.74, 0.7, -0.26], look: [LW[0], LW[1], LW[2] + 0.07], fov: 38, focus: LW, dolly: [-0.03, 0, -0.02] };
const openCU = { pos: [0.38, 0.72, 0.16], look: [0.3, 0.6, -0.69], fov: 42, focus: DW, dolly: [0, 0, -0.1] };
const kidsCam = { pos: [0.3, 1.0, -0.42], look: [0.31, 0.71, 1.05], fov: 57, focus: 'dottie' };                   // both kids, seen from the calendar
const momCam = { pos: [0.08, 1.0, -0.42], look: [-0.64, 1.2, 0.72], fov: 54, focus: 'mom', dolly: [0, 0, 0.04] };
const runCam = { pos: [1.5, 0.85, 1.25], look: [0.3, 0.5, 0.0], fov: 54, focus: 'bean', dolly: [-0.05, 0, -0.08] };
const pullCam = { pos: [1.5, 0.95, 0.8], look: [0.3, 0.6, -0.42], fov: 42, focus: 'bean', dolly: [-0.03, 0, -0.04] };
const lowCam = { pos: [0.8, 0.72, 2.25], look: [0.5, 0.3, 1.2], fov: 60, focus: [0.6, 0.2, 1.3], dolly: [0, 0, 0], shake: 0.5 };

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
const GOLD = { color: '#f0b93a', rough: 0.28, metal: 0.75 };
function chocSanta(s) {                                              // a gold-foil chocolate Santa, origin at its feet, 0.235 tall
  const g = s.prim('group', []), top = [];
  s.prim('cyl', [0.04, 0.055, 0.1], { ...GOLD, parent: g, pos: [0, 0.05, 0] });
  s.prim('cyl', [0.0575, 0.0575, 0.018], { color: '#c0182c', rough: 0.3, metal: 0.5, parent: g, pos: [0, 0.04, 0] });
  top.push(s.prim('sphere', [0.041], { ...GOLD, parent: g, pos: [0, 0.13, 0] }));
  top.push(s.prim('cyl', [0.002, 0.04, 0.065], { color: '#c0182c', rough: 0.3, metal: 0.5, parent: g, pos: [0, 0.188, 0] }));
  top.push(s.prim('sphere', [0.015], { color: '#ffffff', rough: 0.4, metal: 0.3, parent: g, pos: [0, 0.225, 0] }));
  top.push(s.prim('cyl', [0.043, 0.043, 0.014], { color: '#ffffff', rough: 0.4, metal: 0.3, parent: g, pos: [0, 0.158, 0] }));
  for (const sx of [-1, 1]) top.push(s.prim('sphere', [0.007], { color: '#3a2412', rough: 0.4, parent: g, pos: [sx * 0.015, 0.136, 0.037], cast: false }));
  const cap = s.prim('cyl', [0.036, 0.04, 0.008], { color: '#5a2f17', rough: 0.6, parent: g, pos: [0, 0.103, 0] });
  return { g, top, cap };
}
function key(s) {                                                    // origin at the tip, shaft along +z, ring at the far end
  const g = s.prim('group', []);
  s.prim('box', [0.01, 0.01, 0.075], { ...GOLD, parent: g, pos: [0, 0, 0.0375] });
  for (const z of [0.008, 0.026]) s.prim('box', [0.008, 0.02, 0.01], { ...GOLD, parent: g, pos: [0, -0.012, z] });
  s.prim('cyl', [0.03, 0.03, 0.01], { ...GOLD, parent: g, pos: [0, 0, 0.1], rot: [0, 0, PI / 2] });
  s.prim('cyl', [0.016, 0.016, 0.012], { color: '#2a1d1a', rough: 0.8, parent: g, pos: [0, 0, 0.1], rot: [0, 0, PI / 2], cast: false });
  return g;
}
const NUMS = [7, 18, 3, 22, 11, 1, 14, 5, 20, 9, 16, 23, 2, 12, 19, 6, 21, 10, 17, 4, 13, 8, 15, 0];
const DOORCOL = ['#1f7a3f', '#f4efe4', '#c9971a', '#8e1a24'], FOIL = ['#f0b93a', '#d9dde3', '#c0182c', '#2e8a4c', '#f0b93a', '#d9dde3'];
const drawDoor24 = (c, cv) => {
  const w = cv.width, h = cv.height, g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#ffe680'); g.addColorStop(0.5, '#f2b632'); g.addColorStop(1, '#c58a12'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#a01822'; c.lineWidth = w * 0.03; c.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
  c.fillStyle = '#a01822'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${w * 0.5}px "DejaVu Sans", sans-serif`; c.fillText('24', w * 0.47, h * 0.56);
  c.fillStyle = '#fff6c8'; for (const [x, y, r] of [[0.8, 0.16, 0.03], [0.2, 0.86, 0.022], [0.86, 0.84, 0.018]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, rr = (i % 2 ? 0.45 : 1) * r * w; c.lineTo(x * w + cos(a) * rr, y * h + sin(a) * rr); } c.fill(); }
  // Dottie's bite: a chunk out of the top-left corner with tooth scallops, and spoon scratches by the latch
  c.fillStyle = '#2b1710'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w * 0.2, 0, PI / 2); c.closePath(); c.fill();
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * PI / 2; c.beginPath(); c.arc(cos(a) * w * 0.2, sin(a) * w * 0.2, w * 0.034, 0, PI * 2); c.fill(); }
  c.strokeStyle = '#b98a2e'; c.lineWidth = w * 0.012; c.beginPath(); c.arc(0, 0, w * 0.245, 0.1, PI / 2 - 0.1); c.stroke();
  c.strokeStyle = 'rgba(120,80,10,0.7)'; c.lineWidth = w * 0.008; for (const [x0, y0, x1, y1] of [[0.9, 0.36, 0.97, 0.3], [0.9, 0.62, 0.98, 0.68], [0.92, 0.42, 0.985, 0.4]]) { c.beginPath(); c.moveTo(x0 * w, y0 * h); c.lineTo(x1 * w, y1 * h); c.stroke(); }
};
const drawFlake = (c, cv) => { const w = cv.width, r = w * 0.4; c.strokeStyle = '#fff6dc'; c.lineWidth = w * 0.07; c.lineCap = 'round'; c.translate(w / 2, w / 2);
  for (let i = 0; i < 6; i++) { c.rotate(PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.25, -r * 0.8); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.25, -r * 0.8); c.stroke(); } };
const drawStar = (c, cv) => { const w = cv.width; c.fillStyle = '#ffd84a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, rr = (i % 2 ? 0.2 : 0.44) * w; c.lineTo(w / 2 + cos(a) * rr, w / 2 + sin(a) * rr); } c.fill(); };
const drawTag = (c, cv) => {
  const w = cv.width, h = cv.height; c.strokeStyle = '#c0182c'; c.lineWidth = h * 0.07; c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
  c.fillStyle = '#c0182c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${h * 0.6}px "DejaVu Sans", sans-serif`; c.fillText('MOM', w * 0.42, h * 0.54);
  const hx = w * 0.85, hy = h * 0.5, r = h * 0.17; c.beginPath(); c.moveTo(hx, hy + r * 1.3); c.bezierCurveTo(hx - r * 2.2, hy - r * 0.2, hx - r * 0.9, hy - r * 1.7, hx, hy - r * 0.5); c.bezierCurveTo(hx + r * 0.9, hy - r * 1.7, hx + r * 2.2, hy - r * 0.2, hx, hy + r * 1.3); c.fill();
};

export function setup(s) {
  // ---- Christmas tree in front of the window (as in EP07/EP08)
  const tree = s.tree = s.prim('group', [], { pos: [TREE[0], 0, TREE[1]] });
  s.prim('cyl', [0.06, 0.07, 0.3], { color: '#6b4226', rough: 0.8, parent: tree, pos: [0, 0.15, 0] });
  const layers = [[0.5, 0.56, 0.5], [0.4, 0.5, 0.85], [0.3, 0.46, 1.17], [0.19, 0.4, 1.47]];
  for (const [r, h, y] of layers) s.prim('cyl', [0, r, h], { color: '#2e8a4c', rough: 0.85, parent: tree, pos: [0, y, 0] });
  for (const rz of [0, PI / 4]) s.prim('box', [0.15, 0.15, 0.035], { color: '#ffd84a', emissive: '#ffc93a', ei: 2.6, parent: tree, pos: [0, 1.73, 0], rot: [0, 0, rz], cast: false });
  s.twinkle = [];
  const cols = ['#ff4a4a', '#ffd23a', '#4aa8ff', '#ff7fd0', '#ffffff', '#5dff8a'];
  layers.forEach(([r, h, y], li) => {
    const n = [9, 8, 6, 4][li];
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI + li * 0.9, f = 0.12 + 0.5 * ((k * 7 + li * 3) % 5) / 5, rr = r * (1 - f) + 0.012, py = y - h / 2 + f * h;
      if (k % 2 === 0) s.prim('sphere', [0.04], { color: ['#e33b3b', '#f2b632', '#3f7fe0', '#e04a9a'][(k / 2 + li) % 4 | 0], rough: 0.25, metal: 0.4, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr] });
      else { const col = cols[(k + li * 2) % cols.length], m = s.prim('sphere', [0.022], { color: col, emissive: col, ei: 3, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr], cast: false }); s.twinkle.push({ m: m.material, ph: k * 1.7 + li * 2.3 }); }
    }
  });
  s.treeGlow = s.addLight('point', { color: '#ffc27a', distance: 4.5, pos: [0.05, 1.15, -1.25] });
  // coloured bulbs on the front wall (the background of every shot that looks back at the kids)
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 });
    const c2 = cols[(k + 3) % cols.length], m2 = s.prim('sphere', [0.035], { color: c2, emissive: c2, ei: 3, pos: [x + 0.15, 1.24 - 0.12 * sin(k / 14 * PI), 2.36], cast: false }); s.twinkle.push({ m: m2.material, ph: k * 1.3 + 2 }); }
  gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-0.82, 0.13, -1.5], rot: [0, 0.3, 0] });
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.8, 0.33, -1.5], rot: [0, -0.3, 0] });
  gift(s, [0.3, 0.34, 0.28], '#ff7fb8', '#ffffff', { pos: [-0.6, 0.17, -1.12], rot: [0, -0.2, 0] });
  gift(s, [0.24, 0.2, 0.24], '#3f6fe0', '#e8eef5', { pos: [0.98, 0.1, -1.25], rot: [0, 0.4, 0] });

  // ---- the advent calendar: a red house with a snowy roof, 23 small doors and a golden door 24
  const cal = s.cal = s.prim('group', [], { pos: CAL });
  s.prim('box', [W, H, 0.07], { color: '#b3202c', rough: 0.6, parent: cal, pos: [0, H / 2, 0] });
  const hw = 0.375, a = rad(36), rise = hw * Math.tan(a);
  for (let k = 0; k < 7; k++) s.prim('box', [2 * (hw - 0.04) * (1 - (k + 0.5) / 7), rise / 7 + 0.002, 0.068], { color: '#b3202c', rough: 0.6, parent: cal, pos: [0, H + rise * (k + 0.5) / 7, 0] });
  for (const sx of [-1, 1]) s.prim('box', [hw / cos(a) + 0.03, 0.04, 0.12], { color: '#f6f7fb', rough: 0.75, parent: cal, pos: [sx * hw / 2, H + rise / 2 + 0.012, 0.004], rot: [0, 0, -sx * a] });
  for (const rz of [0, PI / 4]) s.prim('box', [0.085, 0.085, 0.03], { color: '#ffd84a', emissive: '#ffc93a', ei: 2.6, parent: cal, pos: [0, H + rise + 0.06, 0], rot: [0, 0, rz], cast: false });
  const title = s.label(cal, ['ADVENT'], { w: 0.3, h: 0.075, color: '#fff6dc', font: 'bold 180px "DejaVu Sans", sans-serif' }); title.position.set(0, H + 0.07, 0.036);
  for (let k = 0; k < 10; k++) { const sx = k < 5 ? -1 : 1, f = (k % 5 + 0.5) / 5, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.016], { color: col, emissive: col, ei: 3, parent: cal, pos: [sx * hw * (1 - f) * 1.02, H + rise * f - 0.02, 0.07], cast: false }); s.twinkle.push({ m: m.material, ph: k * 1.9 + 1 }); }
  s.calGlow = s.addLight('spot', { color: '#ffe0c8', angle: 0.95, penumbra: 1, distance: 6, parent: cal, pos: [0, 0.75, 0.15], target: [0, 0.2, 3] });
  s.doors = [];
  NUMS.forEach((n, i) => {
    const col = i % 6, row = i / 6 | 0, x = (col - 2.5) * PITCH, y = H - 0.075 - row * PITCH;
    s.prim('box', [0.088, 0.088, 0.004], { color: '#2b1710', rough: 0.9, parent: cal, pos: [x, y, 0.036], cast: false });          // the empty hole behind the door
    if (!n) { const st = s.label(cal, [''], { w: 0.085, h: 0.085, px: 256, draw: drawStar }); st.position.set(x, y, 0.0385); return; }
    if (i % 3 !== 1) s.prim('sphere', [0.014], { color: FOIL[i % 6], rough: 0.3, metal: 0.7, parent: cal, pos: [x + 0.02 * sin(i * 2.3), y - 0.028, 0.045], cast: false });   // a crumpled wrapper left inside
    const g = s.prim('group', [], { parent: cal, pos: [x - 0.045, y, 0.039] }), dc = DOORCOL[(col + row * 3) % 4];
    s.prim('box', [0.09, 0.09, 0.011], { color: dc, rough: 0.55, parent: g, pos: [0.045, 0, 0.0055] });
    const lb = s.label(g, [String(n)], { w: 0.08, h: 0.08, px: 128, color: dc === '#f4efe4' ? '#a01822' : '#ffffff', font: 'bold 78px "DejaVu Sans", sans-serif' }); lb.position.set(0.045, 0, 0.0115);
    s.doors.push({ g, a: rad(62 + 58 * ((i * 37) % 11) / 10), ph: i * 1.7 });
  });
  for (const sx of [-1, 1]) { const fl = s.label(cal, [''], { w: 0.13, h: 0.13, px: 256, draw: drawFlake }); fl.position.set(sx * 0.235, 0.19, 0.036); }
  // door 24: hinge on the left, bow over the latch, padlock + MOM tag under the bow
  s.prim('box', [D24.w - 0.01, D24.w - 0.01, 0.004], { color: '#ffd84a', emissive: '#ffb81e', ei: 0, rough: 0.5, parent: cal, pos: [0, D24.y, 0.036], cast: false });
  s.hole = cal.children[cal.children.length - 1];
  const d24 = s.d24 = s.prim('group', [], { parent: cal, pos: [D24.x, D24.y, 0.04] });
  s.prim('box', [D24.w, D24.w, 0.016], { color: '#e0a526', rough: 0.35, metal: 0.5, parent: d24, pos: [D24.w / 2, 0, 0.008] });
  const face = s.label(d24, [''], { w: D24.w - 0.006, h: D24.w - 0.006, px: 512, bg: '#f2b632', draw: drawDoor24 }); face.position.set(D24.w / 2, 0, 0.0165); face.material.roughness = 0.38; face.material.metalness = 0.35;
  s.prim('sphere', [0.004], { color: '#ffffff', rough: 0.2, parent: d24, pos: [0.027, 0.085, 0.02], cast: false });                   // the bit of tooth she left in it
  s.glint = s.prim('sphere', [0.012], { color: '#ffffff', emissive: '#ffffff', ei: 0, parent: d24, pos: [0.06, 0.06, 0.03], cast: false });
  const bow = s.bow = s.prim('group', [], { parent: d24, pos: [LOCK[0], 0.0, 0.03] });
  for (const sx of [-1, 1]) s.prim('box', [0.05, 0.034, 0.02], { color: '#c0182c', rough: 0.4, parent: bow, pos: [sx * 0.027, 0.004, 0], rot: [0, 0, sx * 0.5] });
  for (const sx of [-1, 1]) s.prim('box', [0.016, 0.05, 0.008], { color: '#a01822', rough: 0.4, parent: bow, pos: [sx * 0.014, -0.035, -0.004], rot: [0, 0, sx * 0.25] });
  s.prim('sphere', [0.016], { color: '#e33b3b', rough: 0.35, parent: bow });
  const lock = s.lock = s.prim('group', [], { parent: d24, pos: LOCK });
  s.prim('box', [0.05, 0.04, 0.016], { ...GOLD, color: '#d9a21e', parent: lock, pos: [0, -0.012, 0] });
  for (const sx of [-1, 1]) s.prim('cyl', [0.0045, 0.0045, 0.03], { color: '#cfd4da', rough: 0.25, metal: 0.8, parent: lock, pos: [sx * 0.014, 0.02, 0] });
  s.prim('cyl', [0.0045, 0.0045, 0.037], { color: '#cfd4da', rough: 0.25, metal: 0.8, parent: lock, pos: [0, 0.035, 0], rot: [0, 0, PI / 2] });
  s.prim('sphere', [0.0055], { color: '#2a1d1a', rough: 0.8, parent: lock, pos: [0, -0.01, 0.008], cast: false });
  s.prim('box', [0.005, 0.005, 0.016], { color: '#2a1d1a', rough: 0.8, parent: lock, pos: [0, -0.02, 0.001], cast: false });
  const tagG = s.tagG = s.prim('group', [], { parent: lock, pos: [0, -0.034, 0.004] });
  s.prim('box', [0.116, 0.066, 0.003], { color: '#fff7df', rough: 0.8, parent: tagG, pos: [0.01, -0.04, 0] });
  const tl = s.label(tagG, [''], { w: 0.11, h: 0.06, px: 512, draw: drawTag }); tl.position.set(0.01, -0.04, 0.002);
  s.goldGlow = s.addLight('point', { color: '#ffc94a', distance: 4, parent: cal, pos: [0, D24.y, 0.3] });
  // the chocolate Santa behind door 24 and the one Mom walks off with
  s.santaC = chocSanta(s); cal.add(s.santaC.g); s.santaH = chocSanta(s); s.scene.remove(s.santaH.g);
  // the key: one in Mom's hand, one that goes into the lock
  s.keyH = key(s); s.scene.remove(s.keyH); s.keyW = key(s); cal.add(s.keyW);

  // ---- foil wrappers: on the floor round Dottie, on the table, and a few still falling in the first shot
  s.fall = [];
  for (let i = 0; i < 44; i++) {
    const r1 = (i * 0.61803) % 1, r2 = (i * 0.41421 + 0.3) % 1, onTable = i % 5 === 0, fall = i >= 38;
    const p = onTable ? [CAL[0] - 0.4 + 0.8 * r1, 0.424, CAL[2] + 0.1 + 0.2 * r2] : [D0[0] - 0.75 + 1.5 * r1, 0.006, D0[1] - 0.75 + 1.0 * r2];
    const m = s.prim('box', [0.05 + 0.02 * r2, 0.005, 0.036], { color: FOIL[i % 6], rough: 0.3, metal: 0.7, pos: fall ? [CAL[0] - 0.3 + 0.6 * r1, 1.0, CAL[2] + 0.12 + 0.1 * r2] : p, rot: [0.15 * sin(i), i * 1.3, 0.2 * cos(i * 2)], cast: !fall });
    if (fall) s.fall.push({ m, ph: i * 2.1, r1 });
  }
  // the piece of chocolate in Dottie's hand
  s.choc = s.prim('box', [0.055, 0.055, 0.014], { color: '#5a2f17', rough: 0.5 }); s.scene.remove(s.choc);
  // the spoon: handle along +y, a hinge two thirds up so it can bend
  const sp = s.spoon = s.prim('group', [], { parent: cal });
  s.prim('cyl', [0.006, 0.007, 0.2], { color: '#cfd4da', rough: 0.2, metal: 0.85, parent: sp, pos: [0, 0.1, 0] });
  s.spoonTop = s.prim('group', [], { parent: sp, pos: [0, 0.2, 0] });
  s.prim('cyl', [0.006, 0.006, 0.07], { color: '#cfd4da', rough: 0.2, metal: 0.85, parent: s.spoonTop, pos: [0, 0.035, 0] });
  const bowl = s.prim('sphere', [0.026], { color: '#cfd4da', rough: 0.2, metal: 0.85, parent: s.spoonTop, pos: [0, 0.09, 0] }); bowl.scale.set(1, 1.35, 0.35);
  s.rest.get(bowl).s.copy(bowl.scale);
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['hook', 'hungry', 'all', 'saved', 'big', 'pull', 'open', 'bit', 'spoon', 'lock', 'door', 'unlock', 'whoa', 'first', 'nooo', 'who'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const SLIP = 1.25;                                                   // pull beat: his hands slip
const BEND = 1.0, BOW = 1.3;                                         // spoon beat: the spoon gives up / the bow drops off
const KEYIN = 0.15, TURN = 0.55, DROP = 0.8, SWING = 1.08;           // unlock beat
const CHOMP = 0.42;                                                  // first beat: seconds before the end
export function base(s, c) {
  const i = I[c.id], t = c.t;
  s.obj('Cake').visible = false; s.obj('BlanketLump').visible = false;
  const pile = s.obj('BlanketPile'); pile.position.set(-1.25, 0.03, -0.35); pile.rotation.set(0, 0.9, 0);
  s.setClock('6:02');
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = 5 + 0.6 * sin(c.T * 3.1);
  if (i >= I.door) { const on = i > I.door || t >= 0.3 ? 1 : 0; s.setLights(on); s.setDoor(on); }
  s.calGlow.intensity = 9 * (s.lit ? 0.45 : 1);
  // the calendar: tips and slides when Bean pulls, rocks back when he lets go, doors flap
  let tilt = 0, slide = 0, flap = 0.12;
  if (i === I.hook) flap = 0.12 + 1.1 * Math.exp(-t * 1.6);
  if (i === I.pull) { if (t < SLIP) { const k = smooth(seg(t, 0.3, SLIP)); tilt = 0.3 * k + 0.012 * sin(t * 45) * k; slide = 0.09 * k; flap = 0.2 + 0.6 * k; }
    else { const u = t - SLIP; tilt = 0.3 * cos(u * 13) * Math.exp(-u * 3.4); slide = 0.09 * (1 - smooth(seg(u, 0, 0.45))); flap = 0.12 + 1.4 * Math.exp(-u * 2.2); } }
  if (i === I.spoon) { const lv = seg(t, 0.15, BEND); tilt = 0.012 * sin(t * 26) * sin(lv * PI); flap = 0.12 + 0.3 * sin(lv * PI); }
  if (i === I.unlock && t > SWING) flap = 0.12 + 0.5 * Math.exp(-(t - SWING) * 2.5);
  s.cal.rotation.x = tilt; s.cal.position.z = CAL[2] + slide;
  for (const d of s.doors) d.g.rotation.y = -(d.a + flap * 0.45 * sin(c.T * 8.5 + d.ph));
  for (const f of s.fall) { const u = i === I.hook ? sat(t * 0.75 + f.r1 * 0.35) : 1; f.m.visible = u < 1; f.m.position.y = lerp(1.25, 0.43, u); f.m.position.x += 0.05 * sin(u * 9 + f.ph); f.m.rotation.x = u * 7 + f.ph; f.m.rotation.z = u * 5; }
  // door 24: bow, padlock, tag, the door itself, what is behind it
  const bowOff = i > I.spoon ? 1 : i === I.spoon ? seg(t, BOW, BOW + 0.45) : 0;
  s.bow.visible = bowOff < 1; s.bow.position.y -= 0.42 * bowOff * bowOff; s.bow.position.z += 0.08 * bowOff; s.bow.rotation.z = -3 * bowOff;
  if (i === I.spoon && t < BOW) s.bow.rotation.z = 0.25 * sin(t * 30) * seg(t, BEND - 0.1, BOW);
  const lockOff = i > I.unlock ? 1 : i === I.unlock ? seg(t, DROP, DROP + 0.4) : 0;
  s.lock.visible = bowOff > 0 && lockOff < 1; s.lock.position.y -= 0.4 * lockOff * lockOff; s.lock.position.z += 0.05 * lockOff; s.lock.rotation.z = (i === I.spoon ? 0.3 * sin((t - BOW) * 11) * Math.exp(-(t - BOW) * 2) : 0) + 2 * lockOff;
  const tag = i > I.lock ? 1 : i === I.lock ? backOut(seg(t, c.w('lock') - 0.02, c.w('lock') + 0.16)) : 0;
  s.tagG.visible = tag > 0.02; s.tagG.scale.setScalar(Math.max(0.02, tag)); s.tagG.rotation.z = i === I.lock ? 0.35 * sin((t - c.w('lock')) * 12) * Math.exp(-Math.max(0, t - c.w('lock')) * 3) : 0.06 * sin(c.T * 2);
  const open = i > I.unlock ? 1 : i === I.unlock ? backOut(seg(t, SWING, SWING + 0.5)) : 0;
  s.d24.rotation.y = -rad(118) * open;
  s.hole.material.emissiveIntensity = 0.45 * sat(open) * (i >= I.first ? 0.45 : 1);
  s.goldGlow.intensity = sat(open) * (i >= I.first ? 0.6 : 0.9 + 0.15 * sin(c.T * 9));
  const sc = s.santaC; sc.g.visible = open > 0.2 && i < I.first; sc.cap.visible = false;
  sc.g.position.set(0, D24.y - 0.115, 0.04 + 0.05 * sat(open)); sc.g.scale.set(1, 1, 0.25 + 0.75 * sat(open)); sc.g.rotation.y = 0.25 * sin(c.T * 2.2) * (i === I.whoa ? 1 : 0);
  s.glint.material.emissiveIntensity = 0; s.keyW.visible = false;
  // the spoon lies on the table until Bean has a go with it
  s.spoon.position.set(0.2, 0.012, 0.21); s.spoon.rotation.set(PI / 2, 0, 1.2); s.spoonTop.rotation.x = i > I.spoon ? -2.3 : -0.5;
  s.dottie.expr({ choc: 1 });
  s.mom.hide();
}
const chocIn = (ch, s) => { ch.hold('choc', s.choc, true, 'R'); s.choc.position.set(0, -0.37, 0.05); s.choc.rotation.set(0.2, 0, 0.3); return ch; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const chew = c => (Math.floor(c.T * 5.5) % 2 ? 'flat' : 'smirk');
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
const santaIn = (ch, s, bitten, arm = 118, k = 1.15) => { const h = s.santaH; ch.hold('santa', h.g, true, 'R'); h.g.position.set(0, -0.3, 0.03); h.g.rotation.set(rad(arm), 0, 0); h.g.scale.setScalar(k / 1.65); for (const o of h.top) o.visible = !bitten; h.cap.visible = !!bitten; return ch; };
// default: both kids look at the calendar
const kids = (s, c, { d = {}, b = {}, dE, bE } = {}) => {
  s.dottie.at(D0[0], D0[1], FD).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [8, 0, 0], ...d }).expr(dE || { eyes: 'open', brows: 'raised', mouth: 'smile', look: [0, -0.3] });
  s.bean.at(B0[0], B0[1], FB).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [10, 0, 0], ...b }).expr(bE || { eyes: 'open', brows: 'worried', mouth: 'flat', look: [0, -0.3] });
};

export const beats = [
  // 1 ─ HOOK: every door hangs open, wrappers are still falling
  { id: 'hook', line: 'L01', music: 'xmas', pad: [0.03, 0.15], cutAt: [1.3],
    shots: [calCU, kidsCam],
    sfx: [{ at: 0.02, name: 'sleigh', gain: 0.6 }, { at: 0.2, name: 'rattle', gain: 0.3 }, { at: 0.7, name: 'plink', gain: 0.4 }, { at: 'w:second', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const fl = sin(c.t * 17) * 9;
      s.bean.at(B0[0], B0[1], FB, Math.abs(sin(c.t * 9)) * 0.03).pose({ armL: [150 + fl, 36, 0], armR: [150 - fl, 36, 0], head: [12, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [0, -0.3] });
      chocIn(s.dottie.at(D0[0], D0[1], FD), s).pose({ armR: [104, -8, 0], armL: [8, 8, 0], head: [8, yawTo(D0, FD, B0) * 0.45, 0] })
        .expr({ eyes: 'half', brows: 'raised', mouth: chew(c), blush: 0.5, look: [-0.6, 0] });
    } },
  // 2 ─ "I got hungry."
  { id: 'hungry', line: 'L02',
    shots: [{ on: 'dottie', dist: 0.82, yaw: 8, pitch: 0, fov: 44 }],
    sfx: [{ at: 'w:hungry', name: 'pop', gain: 0.4 }, { at: -0.2, name: 'chomp', gain: 0.8 }],
    act(s, c) {
      const hu = c.w('hungry'), sh = smooth(seg(c.t, hu - 0.1, hu + 0.15)), eat = smooth(seg(c.t, c.dur - 0.4, c.dur - 0.2)), gone = c.t > c.dur - 0.2;
      const d = s.dottie.at(D0[0], D0[1], FD).pose({ armR: [lerp(74, 122, eat), lerp(16, -12, eat), 0], armL: [lerp(8, 34, sh), lerp(8, 62, sh), 0], head: [6, 0, 7 * sh], torso: [0, 0, 3 * sh] });
      if (!gone) chocIn(d, s);
      d.expr(gone ? { eyes: 'happy', brows: 'raised', mouth: 'smirk', blush: 0.6 } : { eyes: 'half', brows: 'raised', mouth: 'smile', blush: 0.5, look: [0, -0.2] });
      s.bean.at(B0[0], B0[1], FB).pose({ ...HIPS, head: [8, yawTo(B0, FB, D0), 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'flat', look: [0.6, 0] });
    } },
  // 3 ─ "You ate ALL of them?!"
  { id: 'all', line: 'L03',
    shots: [{ on: 'bean', dist: 0.86, yaw: 12, pitch: 0, fov: 44 }, kidsCam],
    sfx: [{ at: 'w:all', name: 'boing', gain: 0.5 }, { at: 'w:them', name: 'thud', gain: 0.4 }],
    act(s, c) {
      const al = c.w('all'), sw = backOut(seg(c.t, al - 0.15, al + 0.08)), hop = 0.05 * sin(seg(c.t, al - 0.1, al + 0.25) * PI);
      s.bean.at(B0[0], B0[1], FB + 14 * sw, hop).pose({ armL: [lerp(20, 6, sw), lerp(14, 66, sw), 0], armR: [lerp(20, 6, sw), lerp(14, 66, sw), 0], head: [8, yawTo(B0, FB, D0) * 0.6, 0], torso: [6 * sw, 0, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.4, 0] });
      s.dottie.at(D0[0], D0[1], FD).pose({ armR: [14, 10, 0], armL: [8, 8, 0], head: [6, yawTo(D0, FD, B0) * 0.6 + 14 * sin(c.t * 11), 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'smirk', blush: 0.5 });
    } },
  // 4 ─ "No! I saved you ONE."
  { id: 'saved', line: 'L04', cutAt: [1.42],
    shots: [{ on: 'dottie', dist: 0.84, yaw: -8, pitch: 0, fov: 44 }, doorCU],
    sfx: [{ at: 'w:no', name: 'pop', gain: 0.4 }, { at: 'w:you', name: 'shimmer', gain: 0.7 }, { at: 'w:one', name: 'ding', gain: 0.5 }, { at: 'w:one', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const sv = c.w('saved'), pt = backOut(seg(c.t, sv - 0.15, sv + 0.08)), no = sin(c.t * 16) * 16 * (1 - sat(c.t / 0.7)), on = c.w('one');
      s.dottie.at(D0[0], D0[1], FD).pose({ armR: [lerp(20, 88, pt), lerp(10, 6, pt), 0], armL: [lerp(8, -8, pt), lerp(8, 30, pt), 0], head: [6, no, -4 * pt], torso: [4 * pt, 0, 0] })
        .expr({ eyes: pt > 0.5 ? 'happy' : 'open', brows: 'raised', mouth: 'grin', blush: 0.5 });
      s.bean.at(B0[0], B0[1], FB).pose({ ...HIPS, head: [8, yawTo(B0, FB, D0) * (1 - pt), 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.5 * (1 - pt), 0] });
      const g = seg(c.t, 1.45, c.dur - 0.1), tw = Math.max(0, sin((c.t - on) * 10)) * (c.t > on - 0.1 ? 1 : 0.4);
      s.glint.position.set(lerp(0.03, 0.21, g), lerp(0.09, -0.08, g), 0.03); s.glint.material.emissiveIntensity = 0.5 + 1.1 * tw; s.glint.scale.setScalar(0.35 + 0.45 * tw);
      s.d24.scale.setScalar(1 + 0.02 * sin(c.t * 9));
    } },
  // 5 ─ "Twenty-FOUR! The BIG one!"  (and he runs)
  { id: 'big', line: 'L05', cutAt: [1.6],
    shots: [{ on: 'bean', dist: 0.86, yaw: 12, pitch: 0, fov: 44 }, runCam],
    sfx: [{ at: 'w:twentyfour', name: 'sparkle', gain: 0.6 }, { at: 1.6, name: 'whoosh', gain: 0.6 }, { at: 1.75, name: 'step', gain: 0.6 }, { at: 1.95, name: 'step', gain: 0.6 }, { at: 2.15, name: 'step', gain: 0.6 }, { at: 2.35, name: 'step', gain: 0.6 }, { at: 2.55, name: 'step', gain: 0.6 }, { at: 2.75, name: 'step', gain: 0.6 }],
    act(s, c) {
      const up = backOut(seg(c.t, 0.25, 0.5)), run = easeInOut(seg(c.t, 1.62, 3.0)), going = c.t > 1.6, st = sin(c.t * 24);
      const p = [lerp(B0[0], AT[0], run), lerp(B0[1], AT[1], run)];
      s.bean.at(p[0], p[1], going ? faceTo(p, [AT[0], AT[1] - 0.4]) : FB, going ? Math.abs(st) * 0.03 * (1 - seg(c.t, 2.9, 3.0)) : 0.05 * Math.abs(sin(c.t * 9)) * up)
        .pose(going ? { armL: [84, 4, 0], armR: [84, 4, 0], legL: 42 * st * (1 - seg(c.t, 2.9, 3.05)), legR: -42 * st * (1 - seg(c.t, 2.9, 3.05)), torso: [16, 0, 0], head: [10, 0, 0] }
          : { armL: [lerp(8, 152, up), 38, 0], armR: [lerp(8, 152, up), 38, 0], head: [12, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
      s.dottie.at(D0[0], D0[1], FD).pose({ armR: [112, -8, 0], armL: [8, 8, 0], head: [6, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', blush: 0.4, look: [0, -0.2] });
    } },
  // 6 ─ he pulls. It does not open. He leaves the ground.
  { id: 'pull', dur: 2.5, cutAt: [SLIP], focus: 'bean',
    shots: [pullCam, lowCam],
    sfx: [{ at: 0.15, name: 'squeak', gain: 0.5 }, { at: 0.35, name: 'creak', gain: 0.6 }, { at: 0.7, name: 'rattle', gain: 0.4 }, { at: 0.9, name: 'creak', gain: 0.7 }, { at: SLIP, name: 'pop', gain: 0.8 }, { at: SLIP + 0.02, name: 'whoosh', gain: 0.8 },
      { at: SLIP + 0.2, name: 'rattle', gain: 0.5 }, { at: SLIP + 0.5, name: 'thud', gain: 0.9 }, { at: SLIP + 0.52, name: 'crash', gain: 0.3 }, { at: SLIP + 0.95, name: 'boing', gain: 0.4 }],
    act(s, c) {
      if (c.t < SLIP) {
        const k = smooth(seg(c.t, 0.3, SLIP)), gr = smooth(seg(c.t, 0, 0.2));
        s.bean.at(AT[0] + 0.02, AT[1] + 0.07 + 0.09 * k, 180).pose({ armL: [lerp(40, 82, gr) + 6 * k, -6, 0], armR: [lerp(40, 82, gr) + 6 * k, -6, 0], torso: [lerp(14, -26, k), 0, tremble(c, 0.7 * k)], head: [lerp(6, 24, k), 0, 0], legL: 26 * k, legR: 10 * k, auto: { blink: false } })
          .expr(k > 0.3 ? { eyes: 'wince', brows: 'angry', mouth: 'teeth', sweat: true } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      } else {
        const u = seg(c.t, SLIP, SLIP + 0.5), e = easeOut(u), land = c.t - (SLIP + 0.5), bounce = land > 0 ? 0.05 * Math.abs(sin(land * 11)) * Math.exp(-land * 5) : 0;
        s.bean.at(lerp(AT[0], 0.62, e), lerp(AT[1] + 0.16, 0.78, u), 180, 0.34 * sin(u * PI) + 0.1 * u + bounce)
          .pose({ armL: [150, 50, 0], armR: [150, 50, 0], legL: 50 * e, legR: 30 * e, head: [10, 0, 0], auto: { blink: false } })
          .expr(land > 0 ? { eyes: 'wince', brows: 'worried', mouth: 'wobble' } : { eyes: 'shock', brows: 'worried', mouth: 'scream' });
        s.bean.group.rotation.x = rad(84) * e;
      }
      const fly = seg(c.t, SLIP, SLIP + 0.5);
      s.dottie.at(D0[0], D0[1], FD + 70 * smooth(fly)).pose({ armR: [112, -8, 0], armL: [8, 8, 0], head: [8 + 16 * fly, 0, 0] })
        .expr(fly > 0.9 ? { eyes: 'half', brows: 'raised', mouth: chew(c), look: [0, 0.6] } : { eyes: 'open', brows: 'raised', mouth: chew(c), look: [0, -0.2] });
    } },
  // 7 ─ "Why won't it OPEN?!"
  { id: 'open', line: 'L06',
    shots: [{ on: 'bean', dist: 0.84, yaw: -12, pitch: 0, fov: 44 }, kidsCam],
    sfx: [{ at: 'w:why', name: 'pop', gain: 0.4 }, { at: 'w:open', name: 'thud', gain: 0.7 }, { at: 'w:open', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const op = c.w('open'), st = backOut(seg(c.t, op - 0.12, op + 0.06)), hop = 0.06 * sin(seg(c.t, op - 0.12, op + 0.2) * PI);
      s.bean.at(B0[0], B0[1], FB, hop).pose({ armL: [lerp(96, 20, st), lerp(20, 30, st), 0], armR: [lerp(96, 20, st), lerp(20, 30, st), 0], torso: [10 * st, 0, tremble(c, 0.4)], head: [14, 0, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', sweat: true, look: [0, -0.3] });
      s.dottie.at(D0[0], D0[1], FD).pose({ armL: [30, 60, 0], armR: [30, 60, 0], head: [6, yawTo(D0, FD, B0) * 0.7, 6] }).expr({ eyes: 'half', brows: 'raised', mouth: 'flat', look: [-0.6, 0] });
    } },
  // 8 ─ "I tried. I even BIT it."
  { id: 'bit', line: 'L07', cutAt: [1.72],
    shots: [{ on: 'dottie', dist: 0.8, yaw: 10, pitch: 0, fov: 44 }, biteCU],
    sfx: [{ at: 'w:tried', name: 'wah', gain: 0.4 }, { at: 'w:bit', name: 'chomp', gain: 0.9 }, { at: -0.55, name: 'sparkle', gain: 0.4 }],
    act(s, c) {
      const ev = c.w('even'), sh = smooth(seg(c.t, 0.2, 0.5)) * (1 - smooth(seg(c.t, ev - 0.15, ev + 0.05))), bt = c.w('bit'), show = backOut(seg(c.t, ev, ev + 0.2));
      s.dottie.at(D0[0], D0[1], FD).pose({ armL: [lerp(8, 30, sh), lerp(8, 62, sh), 0], armR: [lerp(8, 30, sh) + 70 * show, lerp(8, 62, sh) * (1 - show) + 10 * show, 0], head: [6, 0, 6 * sh], torso: [6 * show, 0, 0] })
        .expr(c.t > ev ? { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, -0.2] } : { eyes: 'half', brows: 'raised', mouth: 'flat', look: [0, -0.2] });
      s.bean.at(B0[0], B0[1], FB).pose({ ...HIPS, head: [8, yawTo(B0, FB, D0), 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.6, 0] });
      const tw = Math.max(0, sin((c.t - bt) * 12));
      s.glint.position.set(0.03, 0.088, 0.024); s.glint.material.emissiveIntensity = 3 * tw; s.glint.scale.setScalar(0.35 + 0.5 * tw);
    } },
  // 9 ─ the spoon has a go. The spoon loses. The bow drops off…
  { id: 'spoon', dur: 2.1, focus: DW,
    shots: [spoonCU],
    sfx: [{ at: 0.12, name: 'click', gain: 0.6 }, { at: 0.3, name: 'creak', gain: 0.6 }, { at: 0.6, name: 'squeak', gain: 0.6 }, { at: 0.85, name: 'creak', gain: 0.7 }, { at: BEND, name: 'boing', gain: 0.9 }, { at: BOW + 0.02, name: 'pop', gain: 0.5 }, { at: BOW + 0.45, name: 'plink', gain: 0.7 }, { at: BOW + 0.2, name: 'ding', gain: 0.35 }],
    act(s, c) {
      kids(s, c);
      const inn = backOut(seg(c.t, 0, 0.14)), lv = seg(c.t, 0.15, BEND), bend = backOut(seg(c.t, BEND, BEND + 0.22)), away = easeInOut(seg(c.t, BEND + 0.35, BEND + 0.75));
      // tip wedged in the latch edge of door 24; the handle comes up from below the frame
      const tip = [D24.x + D24.w + 0.006, D24.y - 0.06, 0.05], dir = [-0.22 + 0.1 * sin(lv * PI * 3) * (1 - bend), 0.8, -0.56], n = Math.hypot(...dir), L = 0.29;
      const o = tip.map((v, k) => v - dir[k] / n * L * (0.6 + 0.4 * inn) - (k === 1 ? 0.5 * away : 0));
      s.spoon.position.set(...o); s.spoon.quaternion.setFromUnitVectors(s.spoon.position.clone().set(0, 1, 0), s.spoon.position.clone().set(...dir).normalize());
      s.spoonTop.rotation.x = -0.5 - 1.8 * bend + 0.12 * sin(c.t * 40) * sin(lv * PI);
    } },
  // 10 ─ "Wait… is that a LOCK?"
  { id: 'lock', line: 'L08', cutAt: [1.0],
    shots: [{ on: 'bean', dist: 0.8, yaw: 8, pitch: 0, fov: 44 }, lockCU],
    sfx: [{ at: 'w:wait', name: 'tick', gain: 0.5 }, { at: 'w:lock', name: 'sting', gain: 0.5 }, { at: 'w:lock', name: 'pop', gain: 0.6 }],
    act(s, c) {
      const ln = smooth(seg(c.t, 0.1, 0.5));
      s.bean.at(B0[0], B0[1] - 0.06 * ln, FB).pose({ armR: [lerp(8, 84, ln), 6, 0], armL: [8, 8, 0], torso: [14 * ln, 0, 0], head: [lerp(10, -6, ln), 0, 8 * ln] })
        .expr({ eyes: 'squint', brows: 'skeptic', mouth: 'flat', look: [0, -0.2] });
      s.dottie.at(D0[0], D0[1], FD).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [8, 0, -6 * ln] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.3] });
    } },
  // 11 ─ the door: "Looking for THIS?"   (the music stops)
  { id: 'door', line: 'L09', music: 'stop', pad: [0.8, 0.25], cutAt: [0.72], focus: 'mom',
    shots: [{ ...kidsCam, focus: 'bean', dolly: [0, 0, 0] }, { on: 'mom', dist: 1.15, yaw: 22, pitch: -4, fov: 46, up: 0.0, side: -0.2 }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.5 }, { at: 0.28, name: 'click', gain: 0.8 }, { at: 0.3, name: 'creak', gain: 0.5 }, { at: 0.34, name: 'ding', gain: 0.25 }, { at: 'w:this', name: 'plink', gain: 0.7 }, { at: 'w:this', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      const on = c.t >= 0.3, turn = smooth(seg(c.t, 0.34, 0.58)), th = c.w('this'), up = backOut(seg(c.t, th - 0.25, th));
      if (on) { const m = momAt(s, M1, 96).pose({ armR: [lerp(96, 132, up), 6, 0], armL: [-8, 30, 0], head: [-10, 0, 6], torso: [4, 0, 0] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0, 0.3] });
        m.hold('key', s.keyH, true, 'R'); s.keyH.position.set(0, -0.285, 0.04); s.keyH.rotation.set(rad(-48), 0.5 * sin(c.t * 7), 0.3 * sin(c.t * 5.3)); s.keyH.scale.setScalar(1.5 / 1.65); }
      s.dottie.at(D0[0], D0[1], FD).pose({ armL: [lerp(8, 60, turn), lerp(8, -16, turn), 0], armR: [lerp(8, 60, turn), lerp(8, -16, turn), 0], head: [6, yawTo(D0, FD, M1) * turn, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'o', sweat: on, look: [0.7 * turn, 0] });
      s.bean.at(B0[0], B0[1], FB).pose({ armL: [lerp(8, 60, turn), -16 * turn, 0], armR: [lerp(8, 60, turn), -16 * turn, 0], head: [6, yawTo(B0, FB, M1) * turn, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.7 * turn, 0] });
    } },
  // 12 ─ key, click, and the last door opens
  { id: 'unlock', dur: 2.35, cutAt: [1.0], focus: LW, music: 'finale',
    shots: [keyCU, openCU],
    sfx: [{ at: KEYIN, name: 'slide', gain: 0.4 }, { at: TURN, name: 'click', gain: 0.9 }, { at: TURN + 0.12, name: 'tick', gain: 0.6 }, { at: DROP, name: 'pop', gain: 0.5 }, { at: DROP + 0.38, name: 'plink', gain: 0.6 },
      { at: SWING, name: 'creak', gain: 0.6 }, { at: SWING + 0.12, name: 'shimmer', gain: 0.9 }, { at: SWING + 0.3, name: 'sparkle', gain: 0.8 }, { at: SWING + 0.45, name: 'ding', gain: 0.6 }],
    act(s, c) {
      kids(s, c, { dE: { eyes: 'wide', brows: 'raised', mouth: 'o' }, bE: { eyes: 'wide', brows: 'raised', mouth: 'o' } });
      const inn = easeOut(seg(c.t, KEYIN, KEYIN + 0.3)), turn = smooth(seg(c.t, TURN, TURN + 0.18)), out = seg(c.t, DROP, 1.0);
      const lw = [D24.x + LOCK[0], D24.y + LOCK[1] - 0.01, 0.04 + LOCK[2] + 0.01];
      if (c.t < 1.0) { s.keyW.visible = true; s.keyW.position.set(lw[0] + 0.02 * out, lw[1], lw[2] + 0.2 * (1 - inn) + 0.25 * out); s.keyW.rotation.set(0, 0, rad(90) * turn); s.keyW.scale.setScalar(0.8);
        momAt(s, [M3[0] + 0.06 * out, M3[1] + 0.2 * (1 - inn) * 0.4 + 0.2 * out], 150).pose({ armR: [47 + 4 * (1 - inn), 0, 30 * turn], armL: [-8, 30, 0], torso: [8, 0, 0], head: [20, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0, 0.6] }); }
      const tw = Math.max(0, sin((c.t - SWING) * 14)) * (c.t > SWING + 0.3 ? 1 : 0);
      s.glint.position.set(0.12, 0.02 + 0.03 * sin(c.t * 5), 0.14); s.glint.material.emissiveIntensity = 3 * tw; s.glint.scale.setScalar(0.5 + tw);
    } },
  // 13 ─ "Whoa…"
  { id: 'whoa', line: 'L10', focus: 'dottie',
    shots: [{ ...kidsCam, fov: 54, dolly: [0, 0, 0.1] }],
    sfx: [{ at: 0.05, name: 'shimmer', gain: 0.6 }],
    act(s, c) {
      const ln = smooth(seg(c.t, 0, 0.5));
      s.dottie.at(D0[0] + 0.03, D0[1] - 0.1 * ln, FD).pose({ armL: [lerp(8, 70, ln), -22 * ln, 0], armR: [lerp(8, 70, ln), -22 * ln, 0], torso: [10 * ln, 0, 0], head: [6, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'raised', mouth: 'o', blush: 0.7, look: [0, -0.3] });
      s.bean.at(B0[0] - 0.05, B0[1] - 0.16 * ln, FB).pose({ armL: [lerp(8, 70, ln), -22 * ln, 0], armR: [lerp(8, 70, ln), -22 * ln, 0], torso: [10 * ln, 0, 0], head: [8, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'raised', mouth: 'grin', blush: 0.7, look: [0, -0.3] });
    } },
  // 14 ─ "Moms ALWAYS find it first."  CHOMP
  { id: 'first', line: 'L11', pad: [0.1, 0.75], cutAt: [1.55],
    shots: [momCam, { ...momCam, pos: [0.02, 1.06, -0.3] }],
    sfx: [{ at: 0.05, name: 'whoosh', gain: 0.4 }, { at: 'w:always', name: 'pop', gain: 0.5 }, { at: -CHOMP, name: 'chomp', gain: 1.0 }, { at: -CHOMP + 0.05, name: 'thud', gain: 0.4 }, { at: -0.12, name: 'chomp', gain: 0.5 }],
    act(s, c) {
      const al = c.w('always'), bite = smooth(seg(c.t, c.dur - CHOMP - 0.22, c.dur - CHOMP)), bitten = c.t >= c.dur - CHOMP, wag = backOut(seg(c.t, al - 0.12, al + 0.06)) * (1 - bite);
      const ar = lerp(112, 132, bite) + 5 * wag * sin(c.t * 18);
      const m = momAt(s, M2, FM).pose({ armR: [ar, lerp(-6, -22, bite), 0], armL: [-8, 30, 0], head: [-6 + 12 * bite, 0, 5 * wag], torso: [0, 0, 0] });
      santaIn(m, s, bitten, ar);
      m.expr(bitten ? { eyes: 'happy', brows: 'raised', mouth: chew(c), blush: 0.4, choc: 0.4 } : { eyes: 'half', brows: 'raised', mouth: bite > 0.5 ? 'scream' : 'smirk', look: [0, 0.3] });
      s.dottie.at(-0.02, 1.0, FD + 20).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [20, yawTo([-0.02, 1.0], FD + 20, M2), 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o', look: [0, -0.5] });
      s.bean.at(B0[0], B0[1], FB).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [20, yawTo(B0, FB, M2), 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o', look: [0, -0.5] });
    } },
  // 15 ─ NOOOO!
  { id: 'nooo', line: 'L12', also: [{ line: 'L13', at: 0.05 }], cutAt: [1.3], focus: 'bean',
    shots: [{ ...kidsCam, shake: 1, dolly: [0, 0, 0], focus: 'bean' }, { on: 'mom', dist: 0.9, yaw: 30, pitch: -6, fov: 44 }],
    sfx: [{ at: 0.05, name: 'boom', gain: 0.5 }, { at: 1.35, name: 'chomp', gain: 0.6 }, { at: 1.75, name: 'chomp', gain: 0.5 }],
    act(s, c) {
      const fl = sin(c.t * 30) * 20, kn = smooth(seg(c.t, 0.9, 1.3));
      s.dottie.at(D0[0] - 0.06, D0[1], FD).pose({ armL: [166 - fl, 44, 0], armR: [166 + fl, 44, 0], head: [16, 0, 0], torso: [-6, 0, 0], lift: Math.abs(sin(c.t * 12)) * 0.04, auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      s.bean.at(B0[0] + 0.08, B0[1], FB).pose({ armL: [166 + fl, 44, 0], armR: [166 - fl, 44, 0], head: [16 - 30 * kn, 0, 0], torso: [-6 + 20 * kn, 0, 0], lift: Math.abs(sin(c.t * 12 + 1)) * 0.04 * (1 - kn), auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      santaIn(momAt(s, M2, FM).pose({ armR: [112, -6, 0], armL: [-8, 30, 0], head: [-4, 0, 4 * sin(c.t * 6)] }), s, true, 112)
        .expr({ eyes: 'happy', brows: 'raised', mouth: chew(c), blush: 0.4, choc: 0.4 });
    } },
  // 16 ─ button: "Now… who ate the other twenty-three?"  → loops into "Dottie! It's only December SECOND!"
  { id: 'who', line: 'L14', pad: [0.1, 0.5], cutAt: [1.05, 2.28], focus: 'mom',
    shots: [momCam, { on: 'mom', dist: 0.95, yaw: -16, pitch: -8, fov: 44 }, { ...kidsCam, focus: 'bean', dolly: [0, 0, 0.05] }],
    sfx: [{ at: 'w:now', name: 'gurgle', gain: 0.5 }, { at: 'w:who', name: 'sting', gain: 0.35 }, { at: 2.34, name: 'pop', gain: 0.7 }, { at: 2.44, name: 'pop', gain: 0.7 }, { at: 2.5, name: 'wah', gain: 0.5 }, { at: -0.3, name: 'sleigh', gain: 0.6 }],
    act(s, c) {
      const wh = c.w('who'), stern = smooth(seg(c.t, wh - 0.2, wh)), pt = backOut(seg(c.t, 2.3, 2.42)), pt2 = backOut(seg(c.t, 2.4, 2.52));
      santaIn(momAt(s, M2, FM).pose({ armR: [lerp(112, 96, stern), -6, 0], armL: [lerp(-8, 40, stern), lerp(30, 62, stern), 0], head: [-6 + 12 * stern, 0, 0], torso: [8 * stern, 0, 0] }), s, true, lerp(112, 96, stern))
        .expr(c.t < wh - 0.2 ? { eyes: 'happy', brows: 'raised', mouth: chew(c), choc: 0.4 } : { eyes: 'half', brows: 'angry', mouth: 'flat', choc: 0.4, look: [0, 0.4] });
      const dp = [-0.02, 1.0], fd = FD + 20 * (1 - pt);
      s.dottie.at(D0[0] * pt + dp[0] * (1 - pt), D0[1] * pt + dp[1] * (1 - pt), fd).pose({ armL: [lerp(8, 86, pt), lerp(8, 4, pt), -30 * pt], armR: [8, 8, 0], head: [lerp(20, 8, pt), yawTo(D0, FD, B0) * 0.5 * pt, 0], auto: { blink: false } })
        .expr(pt > 0.3 ? { eyes: 'wide', brows: 'raised', mouth: 'smile', blush: 0.5, look: [0, -0.2] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0, -0.5] });
      s.bean.at(B0[0], B0[1], FB).pose({ armR: [lerp(8, 86, pt2), lerp(8, 4, pt2), -30 * pt2], armL: [8, 8, 0], head: [lerp(20, 8, pt2), yawTo(B0, FB, D0) * 0.5 * pt2, 0], auto: { blink: false } })
        .expr(pt2 > 0.3 ? { eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.3, -0.2] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0, -0.5] });
    } },
];
