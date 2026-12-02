// EP08 — "When your sister tells Santa EVERYTHING"  (EP01 recipe: toy characters, the cozy room at night, ~50 s, Mom catches them)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s), w('word', nth) -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
// New in this episode (all code-built in setup()): a tablet on the table with a live 2D Santa (santa.js, redrawn every frame from the story state),
// two paper lists that unroll across the floor, the "FOR SANTA" cookie plate, candy canes on the EP07 tree.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { drawSanta } from './santa.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const TAB = [0.3, -0.78], LEAN = 0.14;                              // the tablet on the table, leaning back
const SC = [0.3, 0.796, -0.817];                                    // centre of its screen
const TREE = [-0.25, -1.9];
const D0 = [0.12, 0.98], B0 = [0.52, 1.14];                         // the kids in front of the tablet (Dottie nearer, Bean half a step back)
const M1 = [-1.5, 1.05], M2 = [-0.66, 0.72];                        // Mom in the doorway / next to the kids
const LIST = { x: 0.14, z0: 1.18, len: 0.96, w: 0.2 };              // Dottie's list on the floor (runs toward the viewer)
const MLIST = { x0: -0.5, z0: 0.92, x1: 0.16, z1: 2.14, w: 0.42 };  // Mom's list
const PLATE = [0.02, 0.428, -0.58];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const FD = faceTo(D0, TAB), FB = faceTo(B0, TAB), FM = faceTo(M2, TAB);

// ---- shared camera setups
const santaCU = { pos: [0.3, 0.918, 0.05], look: SC, fov: 46, focus: SC, dolly: [0, -0.004, -0.03] };            // the screen fills the frame
const santaIn = { pos: [0.3, 0.93, -0.08], look: [0.3, 0.85, -0.817], fov: 46, focus: SC, dolly: [0, 0, -0.03] };
const kidsCam = { pos: [0.3, 1.0, -0.42], look: [0.31, 0.71, 1.05], fov: 57, focus: 'dottie' };                   // both kids, seen from the tablet
const momCam = { pos: [0.08, 1.0, -0.42], look: [-0.64, 1.2, 0.72], fov: 54, focus: 'mom', dolly: [0, 0, 0.04] };
const lowCam = { pos: [0.5, 0.62, 2.3], look: [0.16, 0.36, 1.2], fov: 60, focus: [0.14, 0.1, 1.9], dolly: [0, 0, 0] };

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
function cane(s, o = {}, k = 1, rough = 0.3) {                      // candy cane from cylinder segments; origin at the top of the hook
  const g = s.prim('group', [], o), r = 0.011 * k, R = 0.03 * k, L = 0.13 * k, n = 7;
  const seg2 = (p, rz, len, i) => s.prim('cyl', [r, r, len], { color: i % 2 ? '#e8203a' : '#ffffff', rough, parent: g, pos: p, rot: [0, 0, rz], cast: false });
  for (let i = 0; i < 5; i++) seg2([-R, -R - L * (i + 0.5) / 5, 0], 0, L / 5 + 0.001, i);
  for (let i = 0; i < n; i++) { const a = PI - (i + 0.5) / n * PI; seg2([cos(a) * R, -R + sin(a) * R, 0], a - PI / 2 + PI, PI * R / n + 0.004, i + 1); }
  s.prim('cyl', [r, r, R * 0.5], { color: '#ffffff', rough, parent: g, pos: [R, -R * 1.25, 0], cast: false });
  return g;
}
const scribble = (lines, title, sub) => (c, cv) => {                // a kid's handwritten list
  const W = cv.width, H = cv.height, u = W / 320; c.fillStyle = '#b3122a'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `bold ${44 * u}px "DejaVu Sans", sans-serif`; c.fillText(title, W / 2, 50 * u); c.font = `bold ${30 * u}px "DejaVu Sans", sans-serif`; c.fillText(sub, W / 2, 96 * u);
  c.strokeStyle = '#b3122a'; c.lineWidth = 5 * u; c.beginPath(); c.moveTo(24 * u, 124 * u); c.lineTo(W - 24 * u, 124 * u); c.stroke();
  c.textAlign = 'left'; c.fillStyle = '#2a1d1a'; c.font = `bold ${25 * u}px "DejaVu Sans", sans-serif`;
  const step = (H - 150 * u) / lines.length;
  lines.forEach((t, i) => { const y = 150 * u + step * (i + 0.5); c.fillText(`${i + 1}. ${t}`, 16 * u, y);
    c.strokeStyle = 'rgba(60,90,160,0.35)'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(12 * u, y + step * 0.42); c.lineTo(W - 12 * u, y + step * 0.42); c.stroke(); });
};
const BAD = ['ate Santa\'s cookies', 'licked the candy canes', 'put them BACK', 'said a bad word', 'hid my shoes', 'peeked at presents', 'fed peas to the dog', 'blamed ME', 'burped at Grandma', 'drew on the wall', 'ate MY cookies', 'did not flush', 'wiped nose on couch', 'woke me at 3 AM', 'ate glue (again)', 'lied to Mom', 'socks in the fridge', 'never shares', 'STILL talking'];
const KIDS = ['never sleep', 'cookies at 3 AM', 'video games at 3 AM', 'peeked at presents', 'broke the window', 'socks EVERYWHERE', 'glitter. why.', 'fed peas to the dog', '"5 more minutes"', 'drew on the wall', 'hid the remote', 'pillow fort forever', 'bath = flood', 'ate my chocolate', 'called Santa at night', 'blamed each other', 'never flush', 'lost 9 shoes', 'are SO loud', 'woke me up AGAIN', 'to be continued…'];

export function setup(s) {
  // ---- Christmas tree in front of the window (as in EP07) + candy canes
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
  for (const [a, y, r] of [[-0.75, 0.6, 0.39], [0.95, 0.6, 0.39], [-0.2, 0.95, 0.27], [0.55, 0.95, 0.27]]) cane(s, { parent: tree, pos: [sin(a) * r, y, cos(a) * r], rot: [0, a, 0.1] }, 1);
  // the one Bean licked: front and centre, shiny, with a drip
  s.wetCane = cane(s, { parent: tree, pos: [0.06, 0.615, 0.4], rot: [0, 0.1, -0.06] }, 1.25, 0.04);
  s.drip = s.prim('sphere', [0.013], { color: '#bfe9ff', rough: 0.02, metal: 0.1, emissive: '#9fdcff', ei: 0.5, parent: s.wetCane, pos: [-0.0375, -0.215, 0.005], cast: false });
  s.glint = s.prim('sphere', [0.012], { color: '#ffffff', emissive: '#ffffff', ei: 0, parent: s.wetCane, pos: [-0.03, -0.1, 0.02], cast: false });
  s.glintLight = s.addLight('point', { color: '#ffffff', distance: 1.2, parent: s.wetCane, pos: [-0.03, -0.1, 0.1] });
  // a second string of coloured bulbs on the front wall (the background of every shot that looks back at the kids)
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 });
    const c2 = cols[(k + 3) % cols.length], m2 = s.prim('sphere', [0.035], { color: c2, emissive: c2, ei: 3, pos: [x + 0.15, 1.24 - 0.12 * sin(k / 14 * PI), 2.36], cast: false }); s.twinkle.push({ m: m2.material, ph: k * 1.3 + 2 }); }
  // a few presents under the tree
  gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-0.82, 0.13, -1.5], rot: [0, 0.3, 0] });
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.8, 0.33, -1.5], rot: [0, -0.3, 0] });
  gift(s, [0.3, 0.34, 0.28], '#ff7fb8', '#ffffff', { pos: [-0.6, 0.17, -1.12], rot: [0, -0.2, 0] });
  gift(s, [0.24, 0.2, 0.24], '#3f6fe0', '#e8eef5', { pos: [0.92, 0.1, -1.2], rot: [0, 0.4, 0] });

  // ---- the tablet: body, live screen, kickstand, a glow that lights the kids
  const tab = s.tab = s.prim('group', [], { pos: [TAB[0], 0.428, TAB[1]], rot: [-LEAN, 0, 0] });
  s.prim('box', [0.46, 0.76, 0.03], { color: '#1b1d26', rough: 0.35, metal: 0.3, parent: tab, pos: [0, 0.38, 0] });
  s.prim('box', [0.1, 0.5, 0.02], { color: '#2b2f3a', rough: 0.5, parent: tab, pos: [0, 0.23, -0.11], rot: [0.42, 0, 0] });
  s.screen = s.label(tab, [''], { w: 0.4, h: 0.7, bg: '#000', px: 1024, emissive: 1 });
  s.screen.position.set(0, 0.38, 0.0158); s.screen.material.color.set('#000000'); s.screen.material.roughness = 0.3; s.screen.material.emissiveIntensity = 0.5;
  s.scv = s.screen.material.map.image; s.sctx = s.scv.getContext('2d');
  s.tabGlow = s.addLight('spot', { color: '#ffe0c8', angle: 0.95, penumbra: 1, distance: 6, parent: tab, pos: [0, 0.45, 0.12], target: [0, 0.3, 3] });

  // ---- the cookie plate that was FOR SANTA
  s.prim('cyl', [0.115, 0.085, 0.014], { color: '#f4f1ea', rough: 0.3, pos: PLATE });
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.02 + 0.07 * ((i * 5) % 7) / 7; s.prim('box', [0.012, 0.006, 0.01], { color: '#c98f4e', rough: 0.9, pos: [PLATE[0] + cos(a) * d, PLATE[1] + 0.011, PLATE[2] + sin(a) * d], rot: [0, a, 0], cast: false }); }
  const note = s.prim('group', [], { pos: [PLATE[0] - 0.01, 0.428, PLATE[2] - 0.15], rot: [-0.3, 0.12, 0] });
  s.prim('box', [0.24, 0.13, 0.006], { color: '#fff7df', rough: 0.8, parent: note, pos: [0, 0.065, 0] });
  const nl = s.label(note, ['FOR', 'SANTA'], { w: 0.22, h: 0.12, color: '#c0182c', font: 'bold 205px "DejaVu Sans", sans-serif' }); nl.position.set(0, 0.065, 0.0036);
  s.prim('cyl', [0.04, 0.034, 0.11], { color: '#dfeaf2', rough: 0.08, parent: s.scene, pos: [0.62, 0.483, -0.6] });           // the milk glass: empty too
  s.prim('cyl', [0.036, 0.031, 0.014], { color: '#ffffff', rough: 0.4, pos: [0.62, 0.436, -0.6], cast: false });
  // Bean's last cookie + the crumbs on his face
  s.cookie = s.prim('group', []); s.scene.remove(s.cookie);
  s.prim('cyl', [0.05, 0.05, 0.016], { color: '#d9a05b', rough: 0.8, parent: s.cookie, rot: [PI / 2, 0, 0] });
  for (const [x, y] of [[0.02, 0.015], [-0.022, 0.02], [0, -0.024], [0.026, -0.016], [-0.02, -0.012]]) s.prim('sphere', [0.008], { color: '#4a2a18', rough: 0.6, parent: s.cookie, pos: [x, y, 0.009], cast: false });
  for (const [x, y] of [[-0.058, 0.058], [-0.04, 0.04], [0.05, 0.05], [0.066, 0.068], [0.03, 0.035], [-0.07, 0.076]]) s.prim('box', [0.011, 0.008, 0.006], { color: '#b97a3a', rough: 0.9, parent: s.bean.head, pos: [x, y, Math.sqrt(0.148 ** 2 - x * x)], rot: [0, 0, x * 30], cast: false });

  // ---- Dottie's list: the roll she holds, the paper on the floor, the roll that runs away
  const paperCol = '#fff6dc';
  s.rollH = s.prim('group', []); s.scene.remove(s.rollH);
  s.prim('cyl', [0.036, 0.036, 0.2], { color: paperCol, rough: 0.8, parent: s.rollH, rot: [0, 0, PI / 2] });
  for (const sx of [-1, 1]) s.prim('sphere', [0.024], { color: '#d8342c', rough: 0.4, parent: s.rollH, pos: [sx * 0.11, 0, 0] });
  s.flap = s.label(s.rollH, [''], { w: 0.2, h: 0.4, bg: paperCol, px: 320, draw: scribble(BAD.slice(0, 5), 'BEAN', 'bad list') }); s.flap.material.side = 2;
  s.paper = s.label(s.scene, [''], { w: LIST.w, h: LIST.len, bg: paperCol, px: 512, draw: scribble(BAD, 'BEAN', 'bad list') }); s.paper.rotation.x = -PI / 2; s.paper.receiveShadow = true;
  s.roll = s.prim('group', []);
  s.prim('cyl', [1, 1, 0.2], { color: paperCol, rough: 0.8, parent: s.roll, rot: [0, 0, PI / 2] });
  for (const sx of [-1, 1]) s.prim('sphere', [0.024], { color: '#d8342c', rough: 0.4, parent: s.roll, pos: [sx * 0.11, 0, 0] });
  // ---- Mom's list: much wider, much longer
  s.mrollH = s.prim('group', []); s.scene.remove(s.mrollH);
  s.prim('cyl', [0.075, 0.075, 0.42], { color: paperCol, rough: 0.8, parent: s.mrollH, rot: [0, 0, PI / 2] });
  for (const sx of [-1, 1]) s.prim('sphere', [0.04], { color: '#2f8a4c', rough: 0.4, parent: s.mrollH, pos: [sx * 0.22, 0, 0] });
  const ml = Math.hypot(MLIST.x1 - MLIST.x0, MLIST.z1 - MLIST.z0); s.mlen = ml;
  s.mpaper = s.label(s.scene, [''], { w: MLIST.w, h: ml, bg: paperCol, px: 512, draw: scribble(KIDS, 'MY KIDS', 'the full list') }); s.mpaper.receiveShadow = true;
  s.mroll = s.prim('group', []);
  s.prim('cyl', [1, 1, 0.42], { color: paperCol, rough: 0.8, parent: s.mroll, rot: [0, 0, PI / 2] });
  for (const sx of [-1, 1]) s.prim('sphere', [0.04], { color: '#2f8a4c', rough: 0.4, parent: s.mroll, pos: [sx * 0.22, 0, 0] });
  s.mroll.rotation.order = 'YXZ';
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['hook', 'nolist', 'unroll', 'goon', 'cookies', 'poison', 'canes', 'eww', 'flip', 'secret', 'seeall', 'nooo', 'door', 'momcookies', 'itwasbean', 'baby', 'list'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const DROP = 0.18, ROLL = 1.02;                                     // unroll beat: the roll hits the floor / hits the wall
const MDROP = 0.25, MROLL = 1.25;                                   // (after the word "list") Mom's roll
function santaState(s, c) {
  const i = I[c.id], t = c.t, g = { t: c.T, talk: c.level('santa'), mood: 'listen', look: [0, 0.15], glasses: i > I.unroll ? 1 : 0, cane: { show: 0 } };
  if (c.id === 'hook') { const b = c.w('bean'); g.mood = t < b ? 'jolly' : 'listen'; g.wave = 1 - smooth(seg(t, b - 0.2, b + 0.1)); g.laugh = t < b ? 0.5 : 0; g.lean = smooth(seg(t, b, b + 0.4)); }
  if (c.id === 'nolist') { g.lean = 1; g.look = [0.5 * sin(t * 4), 0.2]; }
  if (c.id === 'unroll') { g.lean = 1; g.look = [0, 0.8]; g.glasses = smooth(seg(t, 0.2, 0.7)); }
  if (c.id === 'goon') { const go = c.w('go'); g.mood = t < go - 0.15 ? 'jolly' : 'listen'; g.laugh = t < go - 0.3 ? 1 : 0; g.lean = smooth(seg(t, go - 0.2, go + 0.2)); g.cane.show = smooth(seg(t, go + 0.1, go + 0.5)); }
  if (c.id === 'cookies') { const y = c.w('your'); g.mood = t < y + 0.1 ? 'listen' : 'freeze'; g.cane.show = 1; g.lean = 1 - 0.6 * smooth(seg(t, y, y + 0.25)); }
  if (c.id === 'poison') { g.mood = 'skeptic'; g.cane.show = 1; g.look = [0.4, 0]; }
  if (c.id === 'canes') { const a = c.w('and'), b = c.w('back'), stop = smooth(seg(t, b - 0.05, b + 0.1)); g.mood = t < b ? 'lick' : 'freeze'; g.cane = { show: 1, lick: t < b ? 0.72 + 0.28 * sin(t * 9) : 1, drop: 0.35 * smooth(seg(t, b + 0.25, b + 0.6)) }; g.look = [-0.75 * stop, 0.75 * stop]; }
  if (c.id === 'eww') { const b = c.w('bean'); g.mood = t < b - 0.12 ? 'ew' : 'angry'; g.cane = { show: 1, lick: 1, drop: 0.35, fling: seg(t, 0.12, 0.6) }; g.lean = smooth(seg(t, b - 0.15, b + 0.1)); }
  if (c.id === 'flip') { const sh = c.w('she'); g.mood = t < sh ? 'angry' : 'freeze'; g.look = [t < sh ? 0.5 : -0.5, 0.1]; g.lean = t < sh ? 1 : 0.4; }
  if (c.id === 'secret') { g.mood = 'skeptic'; g.look = [0.6 * Math.sign(sin(t * 5)), 0.1]; }
  if (c.id === 'seeall') { const k = c.w('kids'), ii = c.w('i'), ev = c.w('everything'); g.mood = 'stern'; g.lean = smooth(seg(t, k, k + 0.5)); g.zoom = 0.42 * easeInOut(seg(t, ii - 0.25, ii + 0.35)); g.red = smooth(seg(t, k + 0.2, ii + 0.3)); g.look = [0.35 * sin((t - ev) * 5.5) * (t > ev ? 1 : 0), 0]; g.glasses = 1 - smooth(seg(t, 0, 0.3)); }
  if (i === I.nooo) { g.mood = 'stern'; g.red = 0.55; g.glasses = 0; g.card = { kind: 'kids', up: seg(t, 0, 0.3), stamps: [seg(t, 0.42, 0.62), seg(t, 0.82, 1.02)] }; }
  if (i === I.door) { g.mood = 'freeze'; g.red = 0.55 * (1 - seg(t, 0.25, 0.4)); g.glasses = 0; g.card = { kind: 'kids', up: 1, stamps: [1, 1] }; g.look = [-0.8, 0]; }
  if (c.id === 'momcookies') { const y = c.w('you'), l = c.w('last'); g.mood = t < y - 0.1 ? 'cheer' : 'smug'; g.wave = 1 - smooth(seg(t, y - 0.3, y - 0.1)); g.tilt = -0.12 * (1 - smooth(seg(t, y - 0.3, y))); g.look = [-0.7, -0.5];
    g.card = { kind: 'mom', up: seg(t, y - 0.1, y + 0.25), stamps: [seg(t, l, l + 0.2)] }; }
  if (c.id === 'itwasbean') { g.mood = 'smug'; g.card = { kind: 'mom', up: 1, stamps: [1] }; g.look = [-0.7, -0.5]; }
  if (c.id === 'baby') { g.mood = 'skeptic'; g.look = [0.5, 0.2]; }
  if (c.id === 'list') { const l = c.w('list'); g.mood = t < c.w('i') ? 'listen' : 'tired'; g.look = [-0.7, -0.4]; g.palm = smooth(seg(t, l - 0.1, l + 0.3)); g.sweat = t > l; }
  return g;
}
export function base(s, c) {
  const i = I[c.id];
  s.obj('Cake').visible = false; s.obj('BlanketLump').visible = false;
  const pile = s.obj('BlanketPile'); pile.position.set(-1.25, 0.03, -0.35); pile.rotation.set(0, 0.9, 0);
  s.setClock('11:47');
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.4 + 1.6 * sin(c.T * 2.6 + ph);
  s.treeGlow.intensity = 5 + 0.6 * sin(c.T * 3.1);
  if (i >= I.door) { const on = i > I.door || c.t >= 0.3 ? 1 : 0; s.setLights(on); s.setDoor(on); }
  // the screen
  const g = santaState(s, c);
  drawSanta(s.sctx, s.scv.width, s.scv.height, g); s.screen.material.map.needsUpdate = true;
  const red = g.red || 0;
  s.tabGlow.color.setRGB(1, lerp(0.86, 0.22, red), lerp(0.76, 0.16, red)); s.tabGlow.intensity = (9 + 1.2 * sin(c.T * 7.3) * sin(c.T * 2.9)) * (s.lit ? 0.45 : 1) * (1 + 0.5 * red);
  // Dottie's list on the floor (after it has been dropped)
  const u = i > I.unroll ? 1 : i === I.unroll ? easeOut(seg(c.t, DROP, ROLL)) : 0, on = i > I.unroll || (i === I.unroll && c.t >= DROP);
  s.paper.visible = on && u > 0.01; s.paper.scale.set(1, Math.max(0.01, u), 1); s.paper.position.set(LIST.x, 0.012, LIST.z0 + LIST.len * u / 2);
  s.paper.material.map.repeat.set(1, u); s.paper.material.map.offset.set(0, 1 - u);
  const r = lerp(0.04, 0.022, u), bonk = i === I.unroll ? sin(seg(c.t, ROLL, ROLL + 0.35) * PI) : 0;
  s.roll.visible = on; s.roll.children[0].scale.set(r, 1, r); s.roll.position.set(LIST.x, r + 0.012 + 0.05 * bonk, LIST.z0 + LIST.len * u - 0.05 * bonk); s.roll.rotation.x = u * 24;
  // Mom's list
  const lw = i === I.list ? c.w('list') : 0, mu = i === I.list ? easeOut(seg(c.t, lw + MDROP, lw + MROLL)) : 0, mon = i === I.list && c.t >= lw + MDROP;
  const yaw = Math.atan2(MLIST.x1 - MLIST.x0, MLIST.z1 - MLIST.z0);
  s.mpaper.visible = mon && mu > 0.01; s.mpaper.rotation.order = 'YXZ'; s.mpaper.rotation.set(-PI / 2, yaw, 0);
  s.mpaper.scale.set(1, Math.max(0.01, mu), 1); s.mpaper.position.set(lerp(MLIST.x0, MLIST.x1, mu / 2), 0.016, lerp(MLIST.z0, MLIST.z1, mu / 2));
  s.mpaper.material.map.repeat.set(1, mu); s.mpaper.material.map.offset.set(0, 1 - mu);
  const mr = lerp(0.085, 0.05, mu);
  s.mroll.visible = mon; s.mroll.children[0].scale.set(mr, 1, mr); s.mroll.position.set(lerp(MLIST.x0, MLIST.x1, mu), mr + 0.016, lerp(MLIST.z0, MLIST.z1, mu)); s.mroll.rotation.set(mu * 30, yaw, 0);
  s.glint.material.emissiveIntensity = 0;
  s.mom.hide();
}
// the list in Dottie's left hand: a = arm forward angle (keeps the paper hanging straight down), open 0..1 = how much paper hangs out
function rollIn(ch, obj, a, hand = 'L', flap = null, open = 1) {
  ch.hold('roll' + obj.id, obj, true, hand); obj.position.set(0, -0.36, 0.04); obj.rotation.set(rad(a), 0, 0);
  if (flap) { flap.scale.set(1, Math.max(0.05, open), 1); flap.position.set(0, -0.03 - 0.2 * open, 0.001); flap.material.map.repeat.set(1, open); flap.material.map.offset.set(0, 1 - open); }
  return ch;
}
const cookieIn = (ch, s, k = 1) => { ch.hold('cookie', s.cookie, true, 'R'); s.cookie.position.set(0, -0.36, 0.05); s.cookie.rotation.set(0, 0, 0); s.cookie.scale.setScalar(k); return ch; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const kidsWatch = (s, c, { dExpr, bExpr, dPose = {}, bPose = {} } = {}) => {        // the default "both listen to Santa" pose
  s.dottie.at(D0[0], D0[1], FD).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [8, 0, 0], ...dPose }).expr(dExpr || { eyes: 'open', brows: 'raised', mouth: 'smile', look: [0, -0.3] });
  s.bean.at(B0[0], B0[1], FB).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [10, 0, 0], ...bPose }).expr(bExpr || { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true, look: [0, -0.3] });
};
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };

export const beats = [
  // 1 ─ HOOK: the call is already running; Dottie holds up a list
  { id: 'hook', line: 'L01', music: 'sneak', cuts: 3,
    shots: [santaCU, { on: 'dottie', dist: 0.98, yaw: -10, pitch: 0, fov: 46, side: 0.06 }, kidsCam],
    sfx: [{ at: 0.02, name: 'sleigh', gain: 0.7 }, { at: 'w:everything', name: 'slide', gain: 0.5 }, { at: 'w:bean', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const ev = c.w('everything'), bn = c.w('bean'), open = easeOut(seg(c.t, ev - 0.05, ev + 0.3)), pt = backOut(seg(c.t, bn - 0.15, bn + 0.05)), wave = 1 - smooth(seg(c.t, ev - 0.4, ev - 0.1));
      const a = lerp(128, 100, open) + sin(c.t * 14) * 7 * wave;
      rollIn(s.dottie.at(D0[0], D0[1], FD), s.rollH, a, 'L', s.flap, 0.12 + 0.88 * open)
        .pose({ armL: [a, 16, 0], armR: [lerp(10, 62, pt), lerp(8, 72, pt), 0], head: [8, -30 * pt, 4], lift: Math.abs(sin(c.t * 8)) * 0.02 * wave })
        .expr({ eyes: open > 0.5 ? 'half' : 'happy', brows: 'raised', mouth: open > 0.5 ? 'smirk' : 'grin', blush: 0.5, look: [-0.6 * pt, -0.2 * (1 - pt)] });
      cookieIn(s.bean.at(B0[0], B0[1], FB), s).pose({ armR: [-34, 4, 0], armL: [lerp(120, 30, open) + sin(c.t * 12) * 12 * (1 - open), 26, 0], head: [10, yawTo(B0, FB, D0) * open, 0], torso: [0, 0, 0] })
        .expr(open > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true, look: [0.6, 0] } : { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.4 });
    } },
  // 2 ─ "Dottie, NO! Not the list!"
  { id: 'nolist', line: 'L02',
    shots: [{ on: 'bean', dist: 0.86, yaw: 12, pitch: 0, fov: 44 }, kidsCam],
    sfx: [{ at: 'w:no', name: 'boing', gain: 0.5 }, { at: 'w:list', name: 'whoosh', gain: 0.6 }],
    act(s, c) {
      const no = c.w('no'), li = c.w('list'), grab = backOut(seg(c.t, no - 0.1, no + 0.15)), keep = smooth(seg(c.t, no, no + 0.25)), let2 = seg(c.t, c.dur - 0.22, c.dur - 0.04);
      const hop = Math.abs(sin((c.t - li) * 12)) * 0.05 * (c.t > li ? 1 : 0);
      cookieIn(s.bean.at(lerp(B0[0], B0[0] - 0.08, grab), lerp(B0[1], B0[1] - 0.06, grab), FB + 30 * grab, hop), s)
        .pose({ armL: [lerp(40, 88, grab), 34, 0], armR: [-34, 4, 0], torso: [8 * grab, 0, 0], head: [16, 0, 0] })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0.3, -0.5] });
      const a = lerp(100, 172, keep) - 40 * let2;
      rollIn(s.dottie.at(D0[0], D0[1], FD - 18 * keep), s.rollH, a, 'L', s.flap, 1).pose({ armL: [a, lerp(16, 34, keep), 0], armR: [lerp(62, 40, keep), lerp(72, 30, keep), 0], torso: [0, 0, 6 * keep], head: [4, -34 * keep, 0], lift: 0.03 * keep })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5 });
    } },
  // 3 ─ the list hits the floor and keeps going
  { id: 'unroll', dur: 1.6, focus: [0.14, 0.2, 1.7],
    shots: [lowCam],
    sfx: [{ at: DROP, name: 'thud', gain: 0.5 }, { at: DROP + 0.05, name: 'slide', gain: 0.8 }, { at: 0.5, name: 'rattle', gain: 0.35 }, { at: 0.75, name: 'rattle', gain: 0.35 }, { at: ROLL, name: 'knock', gain: 0.8 }, { at: ROLL + 0.05, name: 'boing', gain: 0.5 }],
    act(s, c) {
      const turn = smooth(seg(c.t, 0.1, 0.5)), f = c.t < DROP ? c.t / DROP : 1;
      if (c.t < DROP) { s.roll.visible = true; s.roll.children[0].scale.set(0.04, 1, 0.04); s.roll.position.set(LIST.x, lerp(0.75, 0.05, f * f), lerp(D0[1] + 0.1, LIST.z0, f)); }
      s.dottie.at(D0[0] - 0.1, D0[1] - 0.05, lerp(FD, FD - 150, turn)).pose({ ...HIPS, head: [-10, 0, 0], torso: [-4, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0, 0.5] });
      cookieIn(s.bean.at(B0[0] + 0.06, B0[1] - 0.1, lerp(FB, FB + 150, turn)), s).pose({ armL: [150, 30, 0], armR: [lerp(-34, 150, turn), 30, 0], head: [-14, 0, 0], torso: [0, 0, tremble(c, 0.5)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: c.t > ROLL ? 'wobble' : 'o', sweat: true, look: [0, 0.6] });
    } },
  // 4 ─ "Ho ho ho! Go on…"
  { id: 'goon', line: 'L03', speaker: 'santa', focus: SC, cuts: 2,
    shots: [santaCU, santaIn],
    sfx: [{ at: 'w:ho', name: 'sleigh', gain: 0.6 }, { at: 'w:go', name: 'pop', gain: 0.4 }],
    act(s, c) { kidsWatch(s, c); } },
  // 5 ─ "He ate YOUR cookies!"
  { id: 'cookies', line: 'L04', cuts: 2,
    shots: [{ on: 'dottie', dist: 0.86, yaw: 8, pitch: 0, fov: 44 }, { pos: [-0.02, 0.86, -0.02], look: [0.0, 0.47, -0.62], fov: 40, focus: [0.02, 0.45, -0.6], dolly: [0, -0.03, -0.05] }],
    sfx: [{ at: 'w:your', name: 'pop', gain: 0.5 }, { at: 'w:cookies', name: 'wah', gain: 0.6 }],
    act(s, c) {
      const y = c.w('your'), pt = backOut(seg(c.t, y - 0.2, y));
      s.dottie.at(D0[0], D0[1], FD).pose({ armR: [lerp(10, 78, pt), lerp(8, -4, pt), 0], armL: [lerp(8, 30, pt), lerp(8, 62, pt), 0], head: [lerp(8, -4, pt), 0, -6 * pt], torso: [6 * pt, 0, 0] })
        .expr({ eyes: 'half', brows: 'angry', mouth: 'smirk', look: [0, 0.2] });
      cookieIn(s.bean.at(B0[0], B0[1], FB), s).pose({ armR: [-34, 4, 0], armL: [20, 10, 0], head: [10, 0, 0], torso: [0, 0, tremble(c, 0.4)] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true });
    } },
  // 6 ─ "I was… checking for poison!"  (and in goes the evidence)
  { id: 'poison', line: 'L05',
    shots: [{ on: 'bean', dist: 0.84, yaw: -8, pitch: 0, fov: 44 }, { on: 'bean', dist: 0.66, yaw: 10, pitch: 2, fov: 44 }],
    sfx: [{ at: 'w:checking', name: 'pop', gain: 0.4 }, { at: 'w:poison', name: 'chomp', gain: 0.9 }, { at: -0.3, name: 'chomp', gain: 0.6 }],
    act(s, c) {
      const ch = c.w('checking'), po = c.w('poison'), show = backOut(seg(c.t, ch - 0.2, ch + 0.05)), eat = smooth(seg(c.t, po + 0.2, po + 0.42)), gone = c.t > po + 0.42;
      const b = s.bean.at(B0[0], B0[1], FB + 4).pose({ armR: [lerp(lerp(-34, 62, show), 128, eat), lerp(4, 30, show) * (1 - eat) - 26 * eat, 0], armL: [lerp(20, 50, show), lerp(10, 60, show), 0], head: [10 - 6 * eat, 0, 6 * show], torso: [0, 0, 0] });
      if (!gone) cookieIn(b, s, 1);
      b.expr(gone ? { eyes: 'happy', brows: 'raised', mouth: 'teeth', blush: 0.6 } : show > 0.5 ? { eyes: 'open', brows: 'raised', mouth: 'grin', sweat: true, look: [0, -0.2] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true, look: [0.5, 0] });
      s.dottie.at(D0[0], D0[1], FD).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [6, yawTo(D0, FD, B0), 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0] });
    } },
  // 7 ─ "He licked the candy canes… and put them BACK!"
  { id: 'canes', line: 'L06', cuts: 3,
    shots: [{ on: 'dottie', dist: 0.8, yaw: -10, pitch: 0, fov: 44 }, { pos: [-0.5, 0.74, -1.02], look: [-0.19, 0.55, -1.5], fov: 34, focus: [-0.19, 0.55, -1.5], dolly: [0.03, 0, -0.05] }, santaCU],
    sfx: [{ at: 'w:licked', name: 'squish', gain: 0.6 }, { at: 'w:canes', name: 'shimmer', gain: 0.7 }, { at: 'w:back', name: 'sting', gain: 0.4 }, { at: -0.45, name: 'gurgle', gain: 0.5 }],
    act(s, c) {
      const lk = c.w('licked'), pt = backOut(seg(c.t, lk - 0.15, lk + 0.1)), cn = c.w('canes');
      s.dottie.at(D0[0], D0[1], FD).pose({ armL: [lerp(8, 84, pt), lerp(8, 22, pt), 0], armR: [lerp(8, 40, pt), lerp(8, 50, pt), 0], head: [6, 0, 5 * sin(c.t * 5)], torso: [4, 0, 0] })
        .expr({ eyes: 'wide', brows: 'angry', mouth: 'grin', look: [0, -0.2] });
      s.bean.at(B0[0], B0[1], FB).pose({ armL: [130, 40, 0], armR: [130, 40, 0], head: [-6, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'wince', brows: 'worried', mouth: 'teeth', sweat: true });
      const tw = Math.max(0, sin((c.t - cn) * 9)) * (c.t > cn - 0.2 ? 1 : 0.3);
      s.glint.material.emissiveIntensity = 2.4 * tw; s.glint.scale.setScalar(0.6 + 1.2 * tw); s.glintLight.intensity = 0.25 * tw;
      s.drip.position.y -= 0.02 * ((c.t * 0.8) % 1); s.wetCane.rotation.z += 0.05 * sin(c.t * 3);
    } },
  // 8 ─ "Ewww. BEAN!"
  { id: 'eww', line: 'L07', speaker: 'santa', focus: SC, cuts: 2,
    shots: [santaCU, { on: 'bean', dist: 0.8, yaw: 6, pitch: 2, fov: 44 }],
    sfx: [{ at: 0.12, name: 'whoosh', gain: 0.6 }, { at: 0.62, name: 'crash', gain: 0.35 }, { at: 'w:bean', name: 'thud', gain: 0.6 }],
    act(s, c) {
      const b = c.w('bean'), hit = backOut(seg(c.t, b - 0.05, b + 0.12));
      s.bean.at(B0[0], B0[1], FB).pose({ armL: [lerp(20, 62, hit), -14, 0], armR: [lerp(20, 62, hit), -14, 0], head: [12, 0, 0], torso: [-8 * hit, 0, tremble(c, 0.5)], squash: 1 - 0.07 * hit, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true });
      s.dottie.at(D0[0], D0[1], FD).pose({ ...HIPS, head: [6, yawTo(D0, FD, B0) * 0.6, 4] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.5, 0] });
    } },
  // 9 ─ "Oh yeah? SHE found the hidden presents!"
  { id: 'flip', line: 'L08', music: 'comedy',
    shots: [{ on: 'bean', dist: 0.84, yaw: -12, pitch: 0, fov: 44 }, kidsCam],
    sfx: [{ at: 'w:she', name: 'pop', gain: 0.6 }, { at: 'w:presents', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const oh = c.w('oh'), sh = c.w('she'), up = smooth(seg(c.t, oh, oh + 0.2)) * (1 - smooth(seg(c.t, sh - 0.3, sh - 0.1))), pt = backOut(seg(c.t, sh - 0.15, sh + 0.05));
      s.bean.at(B0[0], B0[1], FB + 16 * pt).pose({ armL: [lerp(8, -10, up), lerp(8, 34, up), 0], armR: [lerp(lerp(8, -10, up), 84, pt), lerp(lerp(8, 34, up), 26, pt), 0], head: [6, yawTo(B0, FB, D0) * pt * 0.5, 0], torso: [4 * pt, 0, 0], lift: 0.04 * sin(sat(pt) * PI) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.4 * pt, 0] });
      s.dottie.at(D0[0], D0[1], FD).pose({ ...(c.t < sh ? HIPS : { armL: [130, 34, 0], armR: [130, 34, 0] }), head: [6, yawTo(D0, FD, B0) * (c.t < sh ? 0.6 : 1), 0], lift: c.t > sh ? 0.05 * sin(seg(c.t, sh, sh + 0.3) * PI) : 0 })
        .expr(c.t < sh ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.5, 0] } : { eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
    } },
  // 10 ─ "That was OUR secret!"
  { id: 'secret', line: 'L09',
    shots: [{ on: 'dottie', dist: 0.82, yaw: 10, pitch: 0, fov: 44 }, kidsCam],
    sfx: [{ at: 'w:our', name: 'thud', gain: 0.5 }, { at: 'w:secret', name: 'squeak', gain: 0.6 }],
    act(s, c) {
      const our = c.w('our'), st = backOut(seg(c.t, our - 0.12, our + 0.05)), sc = c.w('secret'), oops = smooth(seg(c.t, sc + 0.35, sc + 0.55));
      s.dottie.at(D0[0], D0[1], FD - 24).pose({ armL: [lerp(40, 20, st), lerp(40, 14, st), 0], armR: [lerp(40, 20, st), lerp(40, 14, st), 0], torso: [10 * st, 0, 0], head: [4, yawTo(D0, FD - 24, B0) * (1 - oops), 0], lift: 0.05 * sin(sat(st) * PI) })
        .expr(oops > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, -0.2] } : { eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.6, 0] });
      s.bean.at(B0[0], B0[1], FB + 24).pose({ ...HIPS, head: [8, yawTo(B0, FB + 24, D0) * (1 - oops), 0] })
        .expr(oops > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } : { eyes: 'half', brows: 'angry', mouth: 'smirk', look: [0.6, 0] });
    } },
  // 11 ─ "Kids… I see EVERYTHING."   (the music stops; the room turns red)
  { id: 'seeall', line: 'L10', speaker: 'santa', focus: SC, music: 'stop', cuts: 3,
    shots: [santaCU, { ...santaCU, dolly: [0, 0, -0.06] }, { ...kidsCam, fov: 50, shake: 0.4 }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.6 }, { at: 'w:kids', name: 'rumble', gain: 0.6 }, { at: 'w:i', name: 'sting', gain: 0.5 }, { at: 'w:everything', name: 'boom', gain: 0.7 }, { at: 'w:everything', name: 'rumble', gain: 0.7 }],
    act(s, c) {
      const ev = c.w('everything'), hug = smooth(seg(c.t, ev - 0.1, ev + 0.2));
      s.dottie.at(lerp(D0[0], D0[0] + 0.06, hug), D0[1], FD).pose({ armL: [lerp(8, 60, hug), lerp(8, -20, hug), 0], armR: [lerp(8, 60, hug), lerp(8, -20, hug), 0], torso: [-6 * hug, 0, tremble(c, 0.5)], head: [10, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, -0.3] });
      s.bean.at(lerp(B0[0], B0[0] - 0.08, hug), B0[1], FB).pose({ armL: [lerp(8, 60, hug), -20 * hug, 0], armR: [lerp(8, 60, hug), -20 * hug, 0], torso: [-6 * hug, 0, tremble(c, 0.6)], head: [12, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, -0.3] });
    } },
  // 12 ─ NOOOO!  (stamp, stamp)
  { id: 'nooo', line: 'L11', also: [{ line: 'L12', at: 0.1 }], music: 'panic', cuts: 2, focus: SC,
    shots: [santaCU, { ...kidsCam, shake: 1, dolly: [0, 0, 0], focus: 'bean' }],
    sfx: [{ at: 0.44, name: 'boom', gain: 0.7 }, { at: 0.44, name: 'knock', gain: 0.9 }, { at: 0.84, name: 'boom', gain: 0.7 }, { at: 0.84, name: 'knock', gain: 0.9 }],
    act(s, c) {
      const fl = sin(c.t * 30) * 20, kn = smooth(seg(c.t, 1.3, 1.8));
      s.dottie.at(D0[0] - 0.06, D0[1], FD).pose({ armL: [166 - fl, 44, 0], armR: [166 + fl, 44, 0], head: [16 - 30 * kn, 0, 0], torso: [-6 + 20 * kn, 0, 0], lift: Math.abs(sin(c.t * 12)) * 0.04 * (1 - kn), auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      s.bean.at(B0[0] + 0.08, B0[1], FB).pose({ armL: [166 + fl, 44, 0], armR: [166 - fl, 44, 0], head: [16, 0, 0], torso: [-6, 0, 0], lift: Math.abs(sin(c.t * 12 + 1)) * 0.04, auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
    } },
  // 13 ─ the door: "WHO are you talking to?"
  { id: 'door', line: 'L13', music: 'stop', pad: [0.55, 0.2], focus: 'mom',
    shots: [{ ...kidsCam, focus: 'bean', dolly: [0, 0, 0] }, { on: 'mom', dist: 1.2, yaw: -14, pitch: -10, fov: 44, up: 0.02 }],
    sfx: [{ at: 0.28, name: 'click', gain: 0.8 }, { at: 0.3, name: 'creak', gain: 0.5 }, { at: 0.32, name: 'ding', gain: 0.25 }],
    act(s, c) {
      const on = c.t >= 0.3, turn = smooth(seg(c.t, 0.34, 0.6)), hide = smooth(seg(c.t, 0.6, 0.95));
      if (on) momAt(s, M1, 96).pose({ ...HIPS, head: [-12, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      const dp = [lerp(D0[0], 0.14, hide), lerp(D0[1], 0.72, hide)], bp = [lerp(B0[0], 0.5, hide), lerp(B0[1], 0.8, hide)];
      s.dottie.at(dp[0], dp[1], lerp(FD, 12, hide)).pose({ armL: [lerp(120, 40, on ? 1 : 0), lerp(8, 70, hide), 0], armR: [lerp(120, 40, on ? 1 : 0), lerp(8, 70, hide), 0], head: [6, lerp(0, 58, turn) * (1 - hide) - 40 * hide, 0], auto: { blink: false } })
        .expr(hide > 0.5 ? { eyes: 'happy', brows: 'raised', mouth: 'teeth', sweat: true } : { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true, look: [0.7 * turn, 0] });
      s.bean.at(bp[0], bp[1], lerp(FB, -8, hide)).pose({ armL: [lerp(120, 40, on ? 1 : 0), lerp(8, 70, hide), 0], armR: [lerp(120, 40, on ? 1 : 0), lerp(8, 70, hide), 0], head: [6, lerp(0, 58, turn) * (1 - hide) - 44 * hide, 0], auto: { blink: false } })
        .expr(hide > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.6, 0] } : { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true, look: [0.7 * turn, 0] });
    } },
  // 14 ─ "Mom! You ate my cookies LAST year."
  { id: 'momcookies', line: 'L14', speaker: 'santa', focus: SC, music: 'comedy', cuts: 3,
    shots: [santaCU, { ...momCam, pos: [0.16, 0.98, -0.36] }, santaCU],
    sfx: [{ at: 'w:mom', name: 'sleigh', gain: 0.5 }, { at: 'w:you', name: 'slide', gain: 0.5 }, { at: 'w:last', name: 'knock', gain: 0.9 }, { at: 'w:last', name: 'boom', gain: 0.6 }],
    act(s, c) {
      const y = c.w('you'), ck = c.w('cookies'), hit = smooth(seg(c.t, ck - 0.1, ck + 0.15));
      momAt(s, M2, FM).pose({ armL: [lerp(-8, 30, hit), lerp(30, 10, hit), 0], armR: [lerp(-8, 30, hit), lerp(30, 10, hit), 0], head: [-6, 0, 0], torso: [-6 * hit, 0, 0], auto: { blink: hit < 0.5 } })
        .expr(hit > 0.5 ? { eyes: 'shock', brows: 'raised', mouth: 'flat', sweat: true, look: [0, 0.3] } : { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0, 0.3] });
      s.dottie.at(-0.02, 1.0, FD + 20).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [20, yawTo([-0.02, 1.0], FD + 20, M2), 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.5] });
      s.bean.at(B0[0], B0[1], FB).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [20, yawTo(B0, FB, M2), 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.5] });
    } },
  // 15 ─ "…It was Bean."
  { id: 'itwasbean', line: 'L15', pad: [0.35, 0.2],
    shots: [momCam],
    sfx: [{ at: 'w:bean', name: 'pop', gain: 0.6 }, { at: 'w:bean', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const b = c.w('bean'), pt = backOut(seg(c.t, b - 0.18, b));
      momAt(s, M2, FM).pose({ armL: [lerp(-8, 58, pt), lerp(30, 58, pt), 0], armR: [-8, 30, 0], head: [-6, 0, 0], torso: [0, 0, 0] })
        .expr({ eyes: 'half', brows: 'neutral', mouth: 'flat', look: [0, 0.2] });
      s.dottie.at(-0.02, 1.0, FD + 20).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [20, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      s.bean.at(B0[0], B0[1], FB).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [20, 0, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
    } },
  // 16 ─ "I was a BABY!"
  { id: 'baby', line: 'L16',
    shots: [{ on: 'bean', dist: 0.82, yaw: -6, pitch: -2, fov: 44 }],
    sfx: [{ at: 'w:baby', name: 'boing', gain: 0.5 }],
    act(s, c) {
      const bb = c.w('baby'), up = backOut(seg(c.t, bb - 0.12, bb + 0.08));
      s.bean.at(B0[0], B0[1], FB + 30).pose({ armL: [lerp(30, 150, up), 36, 0], armR: [lerp(30, 150, up), 36, 0], head: [16, yawTo(B0, FB + 30, M2) * 0.5, 0], lift: 0.07 * sin(sat(up) * PI) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.3, -0.5] });
      s.dottie.at(-0.02, 1.0, FD + 20).pose({ armL: [8, 8, 0], armR: [8, 8, 0], head: [10, -30, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      momAt(s, M2, FM).pose({ armL: [58, 58, 0], armR: [-8, 30, 0], head: [-6, 0, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
    } },
  // 17 ─ button: "Santa… I have a list TOO."  → loops into "Santa! I wrote down EVERYTHING Bean did!"
  { id: 'list', line: 'L17', focus: 'mom', music: 'finale', pad: [0.2, 0.5], cuts: 3,
    shots: [{ ...momCam, pos: [-0.04, 1.03, -0.42] }, santaCU, { pos: [0.62, 0.7, 2.32], look: [-0.25, 0.62, 1.0], fov: 64, focus: [0.1, 0.1, 1.9] }],
    sfx: [{ at: 0.1, name: 'sleigh', gain: 0.4 }, { at: 'w:list', name: 'whoosh', gain: 0.6 }, { at: 'w:too', name: 'slide', gain: 0.9 }, { at: 'w:too', name: 'rumble', gain: 0.5 }, { at: -0.32, name: 'knock', gain: 0.9 }, { at: -0.3, name: 'sleigh', gain: 0.7 }],
    act(s, c) {
      const i2 = c.w('i'), li = c.w('list'), turn = smooth(seg(c.t, li + MDROP, li + MDROP + 0.4)), out = backOut(seg(c.t, i2 - 0.1, i2 + 0.25)), dropped = c.t >= li + MDROP, sw = smooth(seg(c.t, 0.1, 0.5)) * (1 - out);
      const m = momAt(s, M2, lerp(FM, 24, turn)).pose({ armR: [lerp(-8, 96, out) - (dropped ? 50 : 0), lerp(30, 14, out), 0], armL: [lerp(-8, 40, sw), lerp(30, 60, sw), 0], head: [-6, 0, 8 * sw], torso: [4 * sw, 0, 0] })
        .expr(out > 0.5 ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0, 0.2] } : { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 });
      if (out > 0.05 && !dropped) { m.hold('mroll', s.mrollH, true, 'R'); s.mrollH.position.set(0.04, -0.33, 0.07); s.mrollH.rotation.set(rad(96), 0, 0); s.mrollH.scale.setScalar(sat(out) / 1.65 * 1.25); }
      s.dottie.at(-0.02, 1.0, lerp(FD + 20, FD + 150, turn)).pose({ armL: [8 + 20 * turn, 8 + 50 * turn, 0], armR: [8 + 20 * turn, 8 + 50 * turn, 0], head: [20 - 34 * turn, 0, 0], auto: { blink: false } })
        .expr(dropped ? { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true, look: [0, 0.6] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0, -0.5] });
      s.bean.at(B0[0] + 0.1 - 0.16 * turn, B0[1] + 0.12 * turn, lerp(FB, FB - 150, turn)).pose({ armL: [8 + 150 * turn, 8 + 40 * turn, 0], armR: [8 + 150 * turn, 8 + 40 * turn, 0], head: [20 - 34 * turn, 0, 0], auto: { blink: false } })
        .expr(dropped ? { eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0, 0.6] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0, -0.5] });
    } },
];
