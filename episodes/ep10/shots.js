// EP10 — "In This Town, Your NOSE Glows When You Lie"  (town version: the library's town set at dusk, 20 townspeople, 4 of them speak; ~43 s, no title card)
// Pure data + pose functions so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s), w('word', nth) -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space (blender/library/town.py): x right, y up, z toward the viewer. Main Street runs along x at z = 0; Pickle's shop front is at z = -5.2, x = -11.5,
// its sidewalk is z -4.7..-2.5. Facing 0 = toward +z (the street), 90 = toward +x.
// The room version of this story is kept in episodes/ep10_room (not published: the owner wants "In this town" episodes in an actual town).
import { seg, smooth, easeOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { TOWN_SET, townDusk } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 45], y: [0.05, 40], z: [-30, 25] } };
// the four who speak (keys = speakers in script.json) + sixteen who only react
const CROWD = ['officer', 'baker', 'postie', 'mayor', 'grandma', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'dad', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro'];
export const characters = { kid: TOWN_CAST.kid_cap, girl: TOWN_CAST.kid_pigtails, mum: TOWN_CAST.mum, pickle: TOWN_CAST.pickle, ...Object.fromEntries(CROWD.map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

// ---- blocking marks [x, z]
const K = [-11.8, -3.45], FK = 0;                                   // the kid, under the hole in the window (the pane spans x -14.5..-10.5, the door is at x -9.3)
const G = [-10.95, -3.2], FG = -35;                                 // the girl, next to him, body to the street and head turned to him (so cameras on the street see both faces)
const P0 = [-9.3, -5.0], P1 = [-10.4, -4.1], FP = -40;              // Pickle: in his doorway / out on the sidewalk, body half toward the street
const M0 = [-13.5, -2.4], M1 = [-12.85, -3.2], FM = 85;             // Mum: in the crowd / next to the kid
const SPOT = {                                                      // everybody else: a few along the shop front (they are behind the kid in his close-ups), the rest in a ring on the street
  teen: [-13.3, -4.35], boss: [-12.7, -4.45], officer: [-10.7, -4.6], fishmonger: [-14.6, -2.9], baker: [-13.9, -2.4],
  postie: [-9.2, -2.7], builder: [-8.3, -3.6], jogger: [-10.8, -0.3], artist: [-12.8, -0.45], florist: [-9.3, -1.5],
  mayor: [-12.1, -1.3], grandma: [-13.1, -1.5], kid_backpack: [-11.45, -1.15], dad: [-10.2, -1.2], kid_afro: [-12.6, -2.0], grandpa: [-13.9, -0.9],
};
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const hash = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// ---- shared camera setups
const kidCU = (yaw = -8, dist = 1.0, pitch = 2) => ({ on: 'kid', dist, yaw, pitch, fov: 44 });
const girlCU = (yaw = 14, dist = 0.95, pitch = 2) => ({ on: 'girl', dist, yaw, pitch, fov: 44 });
const noseECU = { on: 'kid', dist: 0.42, yaw: -8, pitch: 0, fov: 40, up: -0.02 };
const front = { pos: [-11.25, 0.84, -1.55], look: [-11.75, 0.86, -4.3], fov: 52, focus: 'kid' };                 // the kid, the hole in the window above him, the gossips behind him
const frontWide = { pos: [-11.5, 1.3, 0.4], look: [-11.7, 1.15, -4.5], fov: 56, focus: 'kid' };              // the same from the middle of the street, over the ring of backs
const reverse = { pos: [-12.45, 1.95, -4.85], look: [-11.5, 0.85, -1.3], fov: 68, focus: 'mayor' };           // from the shop: the townspeople's faces, the street and the houses across it
const reverseLow = { pos: [-11.42, 1.32, -4.8], look: [-11.9, 0.95, -1.3], fov: 62, focus: 'mayor' };
const pickleCU = { on: 'pickle', dist: 1.5, yaw: 38, pitch: 3, fov: 44, anchor: 0.8 };
const pickleECU = { on: 'pickle', dist: 1.12, yaw: 30, pitch: 3, fov: 44, anchor: 0.8 };
const mumCU = { on: 'mum', dist: 1.6, yaw: -30, pitch: 0, fov: 44 };                                           // adult heads are big: stay back
const mumECU = { on: 'mum', dist: 1.2, yaw: -24, pitch: 0, fov: 44 };
const street = { pos: [-6.4, 3.4, 1.6], look: [-11.6, 0.9, -3.6], fov: 54, focus: 'kid' };                      // the "this is a town" view: shop, crowd, lamps, the next houses
const high = { pos: [-11.8, 5.6, -4.9], look: [-11.8, 0.9, -0.6], fov: 60, focus: [-11.8, 1, -1.5], dolly: [0, 3.2, -2.2] };   // over the shop roof, pulling up over the town

// ---- props built in code (setup runs once)
const NOSE_Y = 0.092;                                               // head-local: between the eyes (0.122) and the mouth (0.059)
const SHADED = ['officer', 'postie', 'mayor', 'grandma', 'builder', 'dad', 'kid_backpack', 'baker', 'florist', 'girl'];      // who owns sunglasses, in the order they go on
export function setup(s, THREE) {
  townDusk(s, THREE, { broken: true });
  s.nose = {};
  for (const n of ALL) {
    const ch = s[n];
    const m = s.prim('sphere', [0.021], { color: '#d00000', emissive: '#ff0000', ei: 0, rough: 0.5, parent: ch.head, pos: [0, NOSE_Y, 0.152], cast: false, visible: false });
    s.nose[n] = { m };
  }
  // only the three liars with lines get a light of their own (every extra light costs render time); the town's lamps do the rest
  for (const n of ['kid', 'pickle', 'mum']) s.nose[n].room = s.addLight('point', { color: '#ff2610', distance: 9, parent: s[n].head, pos: [0, 0.3, 0.75] });
  s.crowdGlow = [[-13.4, 1.5, -2.4], [-9.6, 1.5, -2.2]].map(p => s.addLight('point', { color: '#ff2610', distance: 9, pos: p }));
  // sunglasses
  s.shades = {};
  for (const n of SHADED) {
    const sh = s.shades[n] = s.prim('group', [], { parent: s[n].head, pos: [0, 0.122, 0], visible: false });
    for (const sx of [-1, 1]) { const a = sx * 0.33; s.prim('box', [0.074, 0.058, 0.012], { color: '#08090c', rough: 0.45, parent: sh, pos: [sin(a) * 0.154, 0, cos(a) * 0.154], rot: [0, a, 0], cast: false }); }
    s.prim('box', [0.036, 0.012, 0.012], { color: '#11131a', rough: 0.3, parent: sh, pos: [0, 0.012, 0.156], cast: false });
  }
  // the ball: blue with a white band, so it never reads as a nose
  const ball = s.ball = s.prim('group', []);
  s.prim('sphere', [0.1], { color: '#2f7fe0', rough: 0.35, parent: ball });
  s.prim('cyl', [0.1015, 0.1015, 0.035], { color: '#ffffff', rough: 0.4, parent: ball, rot: [0.5, 0, 0.4], cast: false });
  const bh = s.ballH = s.prim('group', []); s.scene.remove(bh);                                    // the copy that sits in the girl's hand
  s.prim('sphere', [0.1], { color: '#2f7fe0', rough: 0.35, parent: bh }); s.prim('cyl', [0.1015, 0.1015, 0.035], { color: '#ffffff', rough: 0.4, parent: bh, rot: [0.5, 0, 0.4], cast: false });
  // a few bits of glass on the sidewalk under the window
  for (let i = 0; i < 9; i++) s.prim('box', [0.05 + 0.04 * hash(i), 0.006, 0.03 + 0.03 * hash(i + 9)], { color: '#cfe9f5', rough: 0.05, metal: 0.2, pos: [-12.6 + 1.0 * hash(i + 20), 0.165, -4.95 + 0.45 * hash(i + 30)], rot: [0, hash(i + 40) * 3, 0], cast: false });
  s.lampBase = s.townLamps.map(l => l.color.clone());
  s.fill = s.addLight('point', { color: '#ffe0bd', distance: 9, pos: [-11.3, 1.9, -1.2] });          // soft fill from the street side, so dusk faces stay readable
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['hook', 'rule', 'who', 'wind', 'bird', 'shades', 'ball', 'yours', 'cover', 'mum', 'blame', 'sorry', 'notmad', 'happy', 'anybody', 'nod', 'town'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const SH0 = 0.18, SHSTEP = 0.085;                                    // 'shades' beat: when the first pair goes on, and the gap to the next
const NOD0 = 0.75, NODSTEP = 0.07;                                   // 'nod' beat: when the first nose lights up, and the gap to the next
// how bright each nose is: 0 = off … 4 = lights the street … 5+ = too bright to look at. flash = how far the whole picture is blown out.
function noseState(c) {
  const i = I[c.id], t = c.t, step = (a, b, at) => a + (b - a) * backOut(seg(t, at, at + 0.16));
  let kid = 0, pickle = 0, mum = 0, flash = 0, crowd = 0;
  if (i === I.hook) kid = step(0, 1.2, c.w('it') + 0.24);
  else if (i <= I.who) kid = 1.2;
  else if (i === I.wind) kid = step(1.2, 2, c.w('wind') + 0.3);
  else if (i === I.bird) kid = step(2, 3, c.w('big') + 0.63);
  else if (i <= I.ball) kid = 3;
  else if (i === I.yours) kid = step(3, 4, c.w('yours') + 0.75);
  else if (i <= I.mum) kid = 4;
  else if (i === I.blame) { const a = c.w('it') + 0.3; kid = step(4, 5.2, a); flash = seg(t, a - 0.02, a + 0.05) * (1 - 0.7 * smooth(seg(t, a + 0.1, a + 0.75))); }
  else if (i === I.sorry) { const me = c.w('me'), off = c.w('sorry') + 0.3, fl = t > me ? (sin(t * 33) > 0.1 ? 1 : 0.3) : 1; kid = t >= off ? 0 : lerp(4.3, 2.2, seg(t, me, off)) * fl; }
  if (i === I.notmad) pickle = step(0, 1.8, c.w('all') + 0.38);
  else if (i > I.notmad) pickle = i >= I.nod ? 3 : 2;
  if (i === I.happy) mum = step(0, 1.8, c.w('it') + 0.34);
  else if (i > I.happy) mum = i >= I.nod ? 3 : 2;
  if (i === I.nod) crowd = t;                                         // each townsperson switches on at its own time (see base)
  if (i === I.town) { crowd = 99; flash = Math.pow(seg(t, c.dur - 0.75, c.dur - 0.03), 1.7); }
  return { kid, pickle, mum, flash, crowd };
}
const LVL = [0, 0.3, 0.8, 1.6, 2.5, 4, 8];
function glow(s, n, k, T, big = 1) {
  const o = s.nose[n], on = k > 0.02, kk = Math.min(6, Math.max(0, k)), pulse = on ? 1 + 0.1 * sin(T * 9 + n.length) * Math.min(1, k / 2) : 1;
  o.m.visible = on;                                                  // no nose at all until it lights up (an unlit one catches the red light of the others and looks lit)
  o.m.material.emissiveIntensity = on ? (0.3 + 0.06 * kk) * pulse * (big > 1 ? 2 : 1) : 0;       // kept low up close: ACES turns a brighter red into orange. From far away (big) the bloom is welcome.
  s[n].expr({ glow: on ? Math.min(1, 0.2 + 0.16 * kk) * (0.9 + 0.1 * pulse) : 0 });               // the red it paints on its owner's face (face.js)
  o.m.scale.setScalar(Math.min(1, kk / 0.8) * (1 + 0.1 * Math.min(kk, 5)) * big);
  if (o.room) { const lo = Math.floor(kk); o.room.intensity = lerp(LVL[lo], LVL[Math.min(6, lo + 1)], kk - lo) * pulse; }
}
const crowdOn = (n, j, t) => t >= NOD0 + j * NODSTEP;
export function base(s, c) {
  const i = I[c.id], g = s.g = noseState(c);
  s.obj('ShopDoor_Pivot').rotation.y = i > I.who ? -1.6 : 0;
  // noses
  const far = i === I.town ? 2.6 + 1.6 * c.u : i === I.nod ? 1.5 : 1;
  glow(s, 'kid', g.kid, c.T, far); glow(s, 'pickle', g.pickle, c.T, far); glow(s, 'mum', g.mum, c.T, far); glow(s, 'girl', 0, c.T);
  let lit = 0;
  CROWD.forEach((n, j) => {
    // two gossips in the background are fibbing from the first frame: the rule is the town's, not the kid's
    const gossip = (n === 'teen' || n === 'boss') && i < I.blame ? 1.1 : 0;
    const k = g.crowd > 0 && crowdOn(n, j, g.crowd) ? 2.4 : gossip; if (g.crowd > 0 && k > 0) lit++;
    glow(s, n, k, c.T, far);
  });
  for (const l of s.crowdGlow) l.intensity = lit / CROWD.length * 7;
  // the street takes the colour of the brightest nose
  const k = Math.min(5, Math.max(g.kid, g.pickle * 0.5, g.mum * 0.5, lit / CROWD.length * 4)), red = sat((k - 1.5) / 2.5);
  s.townLamps.forEach((l, j) => { const b = s.lampBase[j]; l.color.setRGB(lerp(b.r, 1, red), lerp(b.g, 0.05, red), lerp(b.b, 0.03, red)); l.intensity = 9 * (1 + 0.5 * red); });
  s.key.intensity = 2.2 * (1 - 0.1 * k); s.hemi.intensity = 0.35 * (1 - 0.08 * k);
  // the last beat: every window in town turns red too
  const wr = i === I.town ? smooth(seg(c.t, 0.35, 1.0)) : 0, wm = s.mats.town_win;
  if (wm) { wm.emissive.setRGB(1, lerp(0.64, 0.03, wr), lerp(0.19, 0.01, wr)); wm.emissiveIntensity = 1.6 + 1.6 * wr; }
  s.renderer.toneMappingExposure = 0.8 * (1 + 2.4 * g.flash); s.fill.intensity = 12 * (1 - 0.12 * k);
  // sunglasses: on one after another in 'shades', off when the kid's nose goes out, on again when the whole town lights up
  SHADED.forEach((n, j) => {
    const first = (i === I.shades && c.t >= SH0 + j * SHSTEP) || (i > I.shades && i < I.sorry) || (i === I.sorry && c.t < c.w('sorry') + 0.9);
    s.shades[n].visible = n === 'girl' ? (i > I.shades && i < I.sorry && i !== I.ball) || (i === I.sorry && c.t < c.w('sorry') + 0.9) || (i === I.nod && c.t > 1.5) || i === I.town : first;
  });
  // the ball: by the girl's feet until she picks it up, then in her hand, then on the ground again
  s.ball.visible = true; s.ball.position.set(G[0] + 0.36, 0.265, G[1] + 0.12);
  for (const n of ['kid', 'girl', 'pickle', 'mum']) life.idle(s[n], c.T, {});      // weight shifts under the acted poses
  s.pickle.hide(); s.mum.hide();
  townsfolk(s, c);
}
// who everybody is looking at in each beat
const LOOK = { hook: K, rule: G, who: P1, wind: K, bird: K, shades: K, ball: G, yours: K, cover: K, mum: M1, blame: K, sorry: K, notmad: P1, happy: M1, anybody: G, nod: G, town: G };
// ---- the sixteen: stand, watch, and react together
// three of them are not standing there from the start: they walk (or jog) into the scene and stop to watch.  [path to the spot, speed m/s, start time s, gait]
const ARRIVE = {
  postie: [[[-2.6, -3.1], [-7.4, -3.0], SPOT.postie], 1.3, -0.6, 'walk'],
  artist: [[[3.5, 3.6], [-11.6, 3.6], SPOT.artist], 1.15, -2.5, 'walk'],
  jogger: [[[-36, 1.3], [-12.5, 1.1], SPOT.jogger], 3.0, 8.6, 'run'],
};
function townsfolk(s, c) {
  const i = I[c.id], T = c.T;
  life.townAmbient(s, T, { wind: 0, hour: 17.6 });
  CROWD.forEach((n, j) => {
    const ch = s[n], p = SPOT[n], f = faceTo(p, K), h = hash(j), tall = characters[n].height > 1.1, wearing = s.shades[n]?.visible;
    const arr = ARRIVE[n];
    if (arr) {                                                       // still on the way: a real walk with planted feet, eyes already on the commotion
      const tot = life.pathLength(arr[0]), d = life.travel(T, arr[2], arr[1], { accel: 0.5, stopAt: tot });
      if (d < tot - 0.02) { life.walk(ch, arr[0], d, T, { gait: arr[3], look: d > tot - 6 ? [K[0], 1, K[1]] : null }); ch.expr({ eyes: 'open', brows: 'raised', mouth: 'flat' }); return; }
    }
    // standing, alive: weight shifts, uneven arms (town-life.js); the head turns to whoever has the word, everybody a little later than the next
    ch.at(p[0], p[1], f); life.idle(ch, T, { mood: i >= I.yours && i <= I.blame ? 'nervous' : 'calm' });
    const tg = LOOK[c.id] ?? K, tp = LOOK[ORDER[i - 1]] ?? K, d0 = 0.04 + 0.34 * h, turn = life.spring(c.t - d0, 7 + 3 * h, 6);
    const pitchTo = q => (q === K || q === G ? (tall ? -9 : 3) : (tall ? -1 : 12));
    const yaw = lerp(yawTo(p, f, tp, 58), yawTo(p, f, tg, 58), turn) * 0.9, pitch = lerp(pitchTo(tp), pitchTo(tg), turn);
    let pose = { head: [pitch, yaw * 0.8, 0] }, ex = { eyes: 'open', brows: 'raised', mouth: 'flat', look: [Math.max(-0.6, Math.min(0.6, -yaw / 90)), 0] };
    if (i <= I.rule && (n === 'teen' || n === 'boss')) {            // the gossips talk to each other, with their hands
      if (n === 'teen') { s.teen.at(...SPOT.teen, 0); s.boss.at(...SPOT.boss, 0); life.idle(s.teen, T, {}); life.idle(s.boss, T, {}); life.chat(s.teen, s.boss, T); } return;
    }
    if (i === I.who && (n === 'teen' || n === 'boss')) life.react(ch, c.t, 0.05 + 0.2 * h, 'turn', { to: K, stay: true });
    if (i >= I.who && i < I.shades) ex = { ...ex, eyes: j % 2 ? 'half' : 'open', brows: j % 3 ? 'skeptic' : 'raised' };
    ch.pose(pose);
    if (i === I.shades && SHADED.includes(n)) life.react(ch, c.t, SH0 + SHADED.indexOf(n) * SHSTEP - 0.3, 'sunglasses');
    if (i >= I.shades && i <= I.mum) {
      if (wearing) ex = { ...ex, eyes: 'half', mouth: j % 2 ? 'smirk' : 'flat' };
      else { ex = { ...ex, eyes: 'squint', brows: 'worried', mouth: 'teeth' }; if (!(i === I.shades && SHADED.includes(n))) { const k = i === I.shades ? life.spring(c.t - 0.1 - 0.4 * h, 8, 5) : 1; ch.pose({ armL: [118 * k, -26 * k + 8, 0] }); } }   // no sunglasses: a hand in front of the eyes
    }
    if (i === I.blame) {                                             // the flash: everybody leans back and throws their arms up, nearest first
      const u = c.t - (c.w('it') + 0.3) - 0.05 * Math.hypot(p[0] - K[0], p[1] - K[1]) - 0.12 * h;
      if (u > 0) { const k = life.spring(u, 10, 5); ch.pose({ armL: [116 * k, -26 * k + 6, 0], armR: [116 * k, -26 * k + 6, 0], torso: [-13 * k, 0, 0], head: [pitch + 8 * k, yaw * 0.8, 0], legL: 7 * k, legR: 7 * k }); ex = { eyes: 'wince', brows: 'worried', mouth: 'teeth' }; }
      else ex = { ...ex, eyes: 'wide', mouth: 'o' };
    }
    if (i === I.sorry) ex = { ...ex, mouth: c.t > c.w('sorry') + 0.3 + 0.3 * h ? 'smile' : 'flat' };
    if (i === I.notmad || i === I.happy) ex = { ...ex, mouth: 'smile' };
    if (i === I.anybody) ex = { ...ex, eyes: 'wide' };
    if (i === I.nod || i === I.town) {
      const on = i === I.town || crowdOn(n, j, c.t), t0 = NOD0 + j * NODSTEP;
      if (i === I.nod) { life.react(ch, c.t, 0.1 + 0.25 * h, 'nod'); life.react(ch, c.t, t0, 'gasp', { stay: true, amount: 0.7 }); }
      else life.react(ch, c.t + 9, 0, 'gasp', { stay: true, amount: 0.7 });
      ex = on ? { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] } : { eyes: 'happy', brows: 'raised', mouth: 'smile' };
    }
    ch.expr(ex);
  });
}
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const HANG = { armL: [8, 8, 0], armR: [8, 8, 0] };
const show = (s, n, p, f) => { s[n].group.visible = true; return s[n].at(p[0], p[1], f); };
const ballIn = (ch, s, hand = 'L') => { ch.hold('ball', s.ballH, true, hand); s.ballH.position.set(0, -0.4, 0.08); s.ball.visible = false; return ch; };
const girlWatch = (s, c, p = {}, e = {}) => s.girl.at(G[0], G[1], FG).pose({ ...HIPS, head: [2, yawTo(G, FG, K) * 0.5, 4], ...p }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [-0.5, 0], ...e });
const kidIdle = (s, c, p = {}, e = {}) => s.kid.at(K[0], K[1], FK).pose({ armL: [-30, 8, 0], armR: [-30, 8, 0], head: [6, 0, 0], ...p }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, ...e });
const pickleStand = (s, c, p = {}, e = {}) => show(s, 'pickle', P1, FP).pose({ ...HIPS, head: [-12, yawTo(P1, FP, K) * 0.8, 0], ...p }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4], ...e });
const mumStand = (s, c, p = {}, e = {}) => show(s, 'mum', M1, FM).pose({ ...HIPS, head: [-12, yawTo(M1, FM, K) * 0.8, 0], ...p }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4], ...e });
const mumWait = (s, c) => show(s, 'mum', M0, faceTo(M0, K)).pose({ arms: [0, 8, 0], head: [-8, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat' });
// the kid once the grown-ups are on him: head down, looking up at whoever speaks
const kidCaught = (s, c, to, p = {}, e = {}) => s.kid.at(K[0], K[1], FK).pose({ ...HANG, head: [14, yawTo(K, FK, to) * 0.7, 0], ...p }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [to[0] > K[0] ? 0.4 : -0.4, -0.5], ...e });

export const beats = [
  // 1 ─ HOOK: the lie, the nose that tells on him, and a street full of people who saw it
  { id: 'hook', line: 'L01', music: 'sneak', pad: [0.08, 0.42],
    shots: [front],
    sfx: [{ at: 'w:it+0.24', name: 'buzz', gain: 0.9, note: 0 }, { at: 'w:it+0.26', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const on = c.t >= c.w('it') + 0.24, sh = sin(c.t * 16) * (on ? 0 : 1);
      s.kid.at(K[0], K[1], FK).pose({ armL: [on ? 30 : 62 + sh * 10, on ? 20 : 44, 0], armR: [on ? 30 : 62 - sh * 10, on ? 20 : 44, 0], head: [on ? -2 : 8, sh * 10, 0], torso: [on ? -4 : 0, 0, 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', sweat: true, look: [0, 0.75] } : { eyes: 'wide', brows: 'worried', mouth: 'grin', sweat: true });
      girlWatch(s, c); mumWait(s, c);
    } },
  // 2 ─ the rule (and it is everybody's: two noses are already on at the back)
  { id: 'rule', line: 'L02', cuts: 3,
    shots: [girlCU(14, 0.9, 2), noseECU, street],
    sfx: [{ at: 'w:nose', name: 'pop', gain: 0.4 }, { at: 'w:glows', name: 'shimmer', gain: 0.6 }, { at: 'w:lie', name: 'plink', note: 1 }],
    act(s, c) {
      const y = c.w('your'), li = c.w('when'), pt = backOut(seg(c.t, li - 0.1, li + 0.12)), lean = smooth(seg(c.t, 0.1, 0.5));
      s.girl.at(G[0], G[1], FG).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, pt), lerp(30, 6, pt), 0], torso: [6 * lean, 0, 0], head: [4, yawTo(G, FG, K) * 0.5 * (c.t > y ? 1 : 0.2), 6 * lean] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [c.t > y ? -0.5 : 0, 0] });
      const hide = c.t > li - 0.05;
      s.kid.at(K[0], K[1], FK).pose({ armL: hide ? [-34, 8, 0] : [30, 20, 0], armR: hide ? [-34, 8, 0] : [30, 20, 0], head: hide ? [10, -24, 0] : [-2, 0, 0], torso: [0, 0, tremble(c, 0.3)], auto: { blink: false } })
        .expr(hide ? { eyes: 'open', brows: 'raised', mouth: 'o', sweat: true, look: [-0.7, -0.5] } : { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, 0.75] });
      mumWait(s, c);
    } },
  // 3 ─ Pickle comes out of his shop: "Then who broke my WINDOW?"
  { id: 'who', line: 'L03', pad: [0.3, 0.2], cuts: 2,
    shots: [pickleCU, front],
    sfx: [{ at: 0.02, name: 'creak', gain: 0.6 }, { at: 0.12, name: 'thud', gain: 0.7 }, { at: 'w:window', name: 'sting', gain: 0.45 }, { at: 'w:window+0.1', name: 'plink', note: 0 }],
    act(s, c) {
      const wi = c.w('window'), pt = backOut(seg(c.t, wi - 0.2, wi));
      s.obj('ShopDoor_Pivot').rotation.y = -1.6 * easeOut(seg(c.t, 0, 0.25));
      const PP = [P0, P1], tot = life.pathLength(PP), d = life.travel(c.t, 0.05, 2.3, { accel: 0.25, stopAt: tot }), arrive = life.spring(c.t - 0.75, 9, 6);
      s.pickle.group.visible = true; life.walk(s.pickle, PP, d, c.T, { gait: 'brisk', turn: (FP - faceTo(P0, P1)) * smooth(seg(d, tot - 0.5, tot)) });      // he marches out: planted feet, then settles
      s.pickle.pose({ armL: d < tot ? undefined : [lerp(4, -8, arrive), lerp(8, 30, arrive), 0], armR: pt > 0 ? [lerp(4, 96, pt), lerp(8, -40, pt), 0] : undefined, head: [-12, yawTo(P1, FP, K) * 0.8 * sat(arrive), 0] })
        .expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      kidCaught(s, c, P1, { armL: [-34, 8, 0], armR: [-34, 8, 0] }, { mouth: 'wobble' });
      girlWatch(s, c, { head: [10, yawTo(G, FG, P1), 0] }, { mouth: 'flat', brows: 'raised' }); mumWait(s, c);
    } },
  // 4 ─ "It was the WIND!"
  { id: 'wind', line: 'L04',
    shots: [kidCU(-10, 0.95, 2)],
    sfx: [{ at: 'w:wind', name: 'whoosh', gain: 0.5 }, { at: 'w:wind+0.3', name: 'buzz', gain: 0.9, note: 1 }],
    act(s, c) {
      const wd = c.w('wind'), pt = backOut(seg(c.t, wd - 0.2, wd)), on = c.t >= wd + 0.3;
      s.kid.at(K[0], K[1], FK).pose({ armL: [lerp(20, 158, pt), 24, 0], armR: [20, 20, 0], head: [8, 0, -6 * pt], torso: [-4 * pt, 0, 0], lift: 0.03 * sin(sat(pt) * PI), auto: { blink: false } })
        .expr(on ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, 0.6] } : { eyes: 'happy', brows: 'raised', mouth: 'grin', sweat: true });
      girlWatch(s, c); pickleStand(s, c); mumWait(s, c);
    } },
  // 5 ─ "A bird! A really BIG bird!"
  { id: 'bird', line: 'L05', cuts: 2,
    shots: [kidCU(12, 0.85, 2), reverseLow],
    sfx: [{ at: 'w:bird', name: 'squeak', gain: 0.4 }, { at: 'w:big', name: 'sting', gain: 0.4 }, { at: 'w:big+0.63', name: 'buzz', gain: 0.9, note: 2 }],
    act(s, c) {
      const bg = c.w('big'), up = backOut(seg(c.t, bg - 0.2, bg)), on = c.t >= c.w('big') + 0.63, flap = sin(c.t * 15) * 14 * (c.t < bg ? 1 : 0.2);
      s.kid.at(K[0], K[1], FK).pose({ armL: [lerp(60, 150, up) + flap, lerp(50, 60, up), 0], armR: [lerp(60, 150, up) - flap, lerp(50, 60, up), 0], head: [10, 0, flap * 0.3], torso: [6 * up, 0, 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, 0.7] } : { eyes: 'wide', brows: 'raised', mouth: 'grin', sweat: true });
      girlWatch(s, c); pickleStand(s, c, {}, { brows: 'skeptic' }); mumWait(s, c);
    } },
  // 6 ─ too bright: the town puts its sunglasses on, one after another
  { id: 'shades', dur: 1.3, focus: 'mayor',
    shots: [reverse],
    sfx: [...SHADED.slice(0, 9).map((n, j) => ({ at: SH0 + j * SHSTEP, name: 'click', gain: 0.75 })), { at: SH0 + 9 * SHSTEP + 0.1, name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      kidIdle(s, c, {}, { eyes: 'shock', look: [0, 0.7] });
      const on = c.t >= SH0 + 9 * SHSTEP, up = sin(seg(c.t, SH0 + 9 * SHSTEP - 0.25, SH0 + 9 * SHSTEP + 0.2) * PI);
      s.shades.girl.visible = on;
      s.girl.at(G[0], G[1], FG).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 112, up), lerp(30, -26, up), 0], head: [2, yawTo(G, FG, K) * 0.4, 0] }).expr(on ? { eyes: 'half', brows: 'raised', mouth: 'smirk' } : { eyes: 'squint', brows: 'angry', mouth: 'flat' });
      pickleStand(s, c, { armL: [118, -26, 0] }, { eyes: 'squint', brows: 'angry', mouth: 'teeth' }); mumWait(s, c);
    } },
  // 7 ─ "Then whose BALL is this?"
  { id: 'ball', line: 'L06', cuts: 2,
    shots: [girlCU(8, 0.92, 2), front],
    sfx: [{ at: 'w:ball', name: 'boing', gain: 0.5 }, { at: 'w:this', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const bl = c.w('ball'), out = backOut(seg(c.t, bl - 0.18, bl + 0.02));
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [lerp(24, 84, out), lerp(10, 6, out), 0], armR: [-8, 30, 0], torso: [8 * out, 0, 0], head: [4, yawTo(G, FG, K) * 0.5, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'smirk' });
      s.kid.at(K[0], K[1], FK).pose({ armL: [-30, 8, 0], armR: [-30, 8, 0], head: [8, yawTo(K, FK, G) * 0.6 * out, 0], torso: [-8 * out, 0, tremble(c, 0.3)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: out > 0.5 ? 'wobble' : 'teeth', sweat: true, look: [0.6 * out, 0.2] });
      pickleStand(s, c); mumWait(s, c);
    } },
  // 8 ─ "…Yours?"  → full power: the whole street turns red
  { id: 'yours', line: 'L07', pad: [0.3, 1.0], cuts: 2,
    shots: [kidCU(2, 0.85, 2), street],
    sfx: [{ at: 'w:yours+0.75', name: 'buzz', gain: 1, note: 4 }, { at: 'w:yours+0.8', name: 'siren', gain: 0.55 }, { at: 'w:yours+0.78', name: 'rumble', gain: 0.6 }],
    act(s, c) {
      const y = c.w('yours'), on = c.t >= y + 0.75, sh = lerp(0, 1, seg(c.t, y - 0.1, y + 0.2));
      s.kid.at(K[0], K[1], FK).pose({ armL: [lerp(-30, 40, sh), lerp(8, 50, sh), 0], armR: [lerp(-30, 40, sh), lerp(8, 50, sh), 0], head: [8, on ? 0 : 14, on ? 0 : 8], torso: [0, 0, on ? tremble(c, 0.7) : 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, 0.75] } : { eyes: 'happy', brows: 'raised', mouth: 'teeth', sweat: true, blush: 0.4 });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [on ? 30 : 84, 8, 0], armR: [-8, 30, 0], head: [4, yawTo(G, FG, K) * 0.5, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
      pickleStand(s, c, on ? { armL: [118, -26, 0] } : {}); mumWait(s, c);
    } },
  // 9 ─ he covers it with both hands. Somebody steps out of the crowd.
  { id: 'cover', dur: 1.35, focus: 'kid',
    shots: [kidCU(14, 0.9, 2)],
    sfx: [{ at: 0.2, name: 'thud', gain: 0.6 }, { at: 0.22, name: 'squeak', gain: 0.5 }, { at: 0.8, name: 'step', gain: 0.8 }, { at: 1.05, name: 'step', gain: 0.8 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0.06, 0.22)), seen = c.t > 0.95;
      s.kid.at(K[0], K[1], FK).pose({ armL: [lerp(40, 124, k), lerp(50, -30, k), 0], armR: [lerp(40, 124, k), lerp(50, -30, k), 0], head: [seen ? 12 : 4, seen ? -34 : 0, 0], torso: [0, 0, tremble(c, 0.4)], auto: { blink: false } })
        .expr({ eyes: seen ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', sweat: true, look: [seen ? -0.8 : 0.5 * sin(c.t * 9), seen ? 0.3 : -0.2] });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [30, 8, 0], armR: [-8, 30, 0], head: [4, seen ? -30 : yawTo(G, FG, K) * 0.5, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
      pickleStand(s, c);
      const MP = [M0, M1], tot = life.pathLength(MP), d = life.travel(c.t, 0.45, 1.6, { accel: 0.3, stopAt: tot }), arr = life.spring(c.t - 1.15, 9, 6);
      s.mum.group.visible = true; life.walk(s.mum, MP, d, c.T, { gait: 'brisk', turn: (FM - faceTo(M0, M1)) * smooth(seg(d, tot - 0.5, tot)) });
      s.mum.pose({ armL: d < tot ? undefined : [lerp(4, -8, sat(arr)), lerp(8, 30, sat(arr)), 0], armR: d < tot ? undefined : [lerp(4, -8, sat(arr)), lerp(8, 30, sat(arr)), 0], head: [-12, yawTo(M1, FM, K) * 0.8, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
    } },
  // 10 ─ Mum: "Did you break that window?"
  { id: 'mum', line: 'L08', pad: [0.2, 0.2], cuts: 2,
    shots: [mumCU, kidCU(-26, 0.9, 2)],
    sfx: [{ at: 'w:did', name: 'boom', gain: 0.45 }, { at: 'w:window', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const wi = c.w('that'), pt = backOut(seg(c.t, wi - 0.2, wi));
      mumStand(s, c, { armR: [lerp(-8, 80, pt), lerp(30, -30, pt), 0], torso: [8, 0, 0] });
      kidCaught(s, c, M1, { armL: [124, -30, 0], armR: [124, -30, 0], torso: [0, 0, tremble(c, 0.5)] }, { eyes: 'shock', mouth: 'flat' });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [30, 8, 0], armR: [-8, 30, 0], head: [6, yawTo(G, FG, K) * 0.6, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'smirk' });
      pickleStand(s, c);
    } },
  // 11 ─ "SHE did it!"  → supernova
  { id: 'blame', line: 'L09', pad: [0.1, 0.85], cuts: 2, music: 'comedy',
    shots: [kidCU(-14, 1.0, 2), { ...front, shake: 0.6 }],
    sfx: [{ at: 'w:she', name: 'pop', gain: 0.5 }, { at: 'w:it+0.3', name: 'buzz', gain: 1, note: 6 }, { at: 'w:it+0.32', name: 'boom', gain: 0.9 }, { at: 'w:it+0.34', name: 'siren', gain: 0.6 }],
    act(s, c) {
      const d = c.w('she'), pt = backOut(seg(c.t, d - 0.05, d + 0.12)), boom = c.t >= c.w('it') + 0.3;
      s.kid.at(K[0], K[1], FK).pose({ armL: [lerp(8, 84, pt), lerp(8, 64, pt), 0], armR: [8, 14, 0], head: [12, yawTo(K, FK, M1) * 0.6, 0], torso: [4, 0, 0], lift: 0.04 * sin(sat(pt) * PI), auto: { blink: false } })
        .expr(boom ? { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, 0.75] } : { eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.4, 0.4] });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [30, 8, 0], armR: [-8, 30, 0], head: [4, yawTo(G, FG, K), 0] }).expr(boom ? { eyes: 'half', brows: 'neutral', mouth: 'flat' } : { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0] });
      const cover = boom ? { armL: [116, -26, 0], armR: [116, -26, 0], torso: [-10, 0, 0] } : {}, wince = boom ? { eyes: 'wince', brows: 'worried', mouth: 'teeth' } : {};
      mumStand(s, c, cover, wince); pickleStand(s, c, cover, wince);
    } },
  // 12 ─ "Okay! It was ME! I'm sorry!"  → the truth switches it off
  { id: 'sorry', line: 'L10', cuts: 3,
    shots: [kidCU(20, 0.95, 2), kidCU(-4, 0.75, 4), front],
    sfx: [{ at: 'w:okay', name: 'wah', gain: 0.4 }, { at: 'w:me', name: 'scratch', gain: 0.4 }, { at: 'w:sorry+0.05', name: 'powerdown', gain: 0.9 }, { at: 'w:sorry+0.32', name: 'click', gain: 0.9 }, { at: 'w:sorry+0.9', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const ok = c.w('okay'), me = c.w('me'), so = c.w('sorry'), off = c.t >= so + 0.3, up = backOut(seg(c.t, ok - 0.1, ok + 0.12)), dn = smooth(seg(c.t, me + 0.5, so + 0.2)), sob = sin(c.T * 13) * 4;
      s.kid.at(K[0], K[1], FK).pose({ armL: [lerp(lerp(8, 150, up), 40, dn) + sob, lerp(30, 14, dn), 0], armR: [lerp(lerp(8, 150, up), 40, dn) - sob, lerp(30, 14, dn), 0], head: [lerp(16, off ? 4 : -6, dn), yawTo(K, FK, M1) * 0.4 * (1 - dn), sob * 0.5], torso: [10 * dn, 0, tremble(c, 0.4)], auto: { blink: false } })
        .expr(off ? { eyes: 'open', brows: 'raised', mouth: 'o', look: [0, 0.7] } : { eyes: c.t > me - 0.1 && c.t < so ? 'closed' : 'sad', brows: 'sad', mouth: 'scream', sweat: true, blush: 0.4 });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [30, 8, 0], armR: off && c.t < so + 1.05 ? [112, -26, 0] : [-8, 30, 0], head: [6, yawTo(G, FG, K) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: off ? 'smile' : 'smirk', look: [-0.5, 0] });
      mumStand(s, c, {}, { brows: off ? 'raised' : 'angry' }); pickleStand(s, c, {}, { brows: off ? 'raised' : 'angry' });
    } },
  // 13 ─ Pickle: "It's okay. I'm not mad at all."  → and there goes his nose
  { id: 'notmad', line: 'L11', pad: [0.2, 0.7], cuts: 2, music: 'stop',
    shots: [pickleCU, pickleECU],
    sfx: [{ at: 'w:okay', name: 'sparkle', gain: 0.4 }, { at: 'w:all+0.38', name: 'buzz', gain: 1, note: 0 }, { at: 'w:all+0.4', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const sw = c.w('okay'), on = c.t >= c.w('all') + 0.38, tilt = smooth(seg(c.t, sw - 0.2, sw + 0.2));
      show(s, 'pickle', P1, FP).pose({ armL: [lerp(8, 40, tilt), lerp(8, 30, tilt), 0], armR: [lerp(8, 40, tilt), lerp(8, 30, tilt), 0], head: [-12, 0, on ? 0 : 8 * tilt], torso: [on ? 0 : 6 * tilt, 0, 0], auto: { blink: !on } })
        .expr(on ? { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] } : { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 });
      kidCaught(s, c, P1, {}, { eyes: 'sad', brows: 'sad', mouth: 'wobble', sweat: false });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [30, 8, 0], armR: [-8, 30, 0], head: [10, yawTo(G, FG, P1), 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat' });
      mumStand(s, c, {}, { brows: 'raised', mouth: 'smile' });
    } },
  // 14 ─ Mum: "And we are HAPPY to pay for it."  → hers too
  { id: 'happy', line: 'L12', pad: [0.1, 0.7], cuts: 2,
    shots: [mumCU, mumECU],
    sfx: [{ at: 'w:happy', name: 'sparkle', gain: 0.4 }, { at: 'w:it+0.34', name: 'buzz', gain: 1, note: 1 }, { at: 'w:it+0.36', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const on = c.t >= c.w('it') + 0.34, hp = c.w('happy'), sm = smooth(seg(c.t, hp - 0.2, hp + 0.2));
      show(s, 'mum', M1, FM).pose({ armL: [lerp(8, 40, sm), lerp(8, 30, sm), 0], armR: [lerp(8, 40, sm), lerp(8, 30, sm), 0], head: [-4, 0, on ? 0 : -6 * sm], torso: [0, 0, on ? tremble(c, 0.3) : 0], auto: { blink: !on } })
        .expr(on ? { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      kidCaught(s, c, M1, {}, { eyes: 'open', brows: 'raised', mouth: 'o', sweat: false });
      ballIn(s.girl.at(G[0], G[1], FG), s).pose({ armL: [30, 8, 0], armR: [-8, 30, 0], head: [10, yawTo(G, FG, M1), 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
      pickleStand(s, c, { armL: [8, 8, 0], armR: [8, 8, 0] }, { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
    } },
  // 15 ─ the girl turns to the whole street: "Does ANYBODY here tell the truth?"
  { id: 'anybody', line: 'L13', pad: [0.15, 0.25], cuts: 2, music: 'spooky',
    shots: [{ pos: [-10.7, 0.82, -1.6], look: [-10.95, 0.78, -3.2], fov: 44, focus: 'girl' }, reverse],
    sfx: [{ at: 'w:anybody', name: 'whoosh', gain: 0.5 }, { at: 'w:truth', name: 'plink', note: 2 }],
    act(s, c) {
      const turn = smooth(seg(c.t, 0, 0.3)), an = c.w('anybody'), sp = backOut(seg(c.t, an - 0.15, an + 0.1));
      ballIn(s.girl.at(G[0], G[1], lerp(FG, 14, turn)), s).pose({ armL: [lerp(30, 70, sp), lerp(8, 60, sp), 0], armR: [lerp(-8, 70, sp), lerp(30, 60, sp), 0], head: [8, sin(c.t * 5) * 22 * sp, 0], torso: [-4, 0, 0] })
        .expr({ eyes: 'half', brows: 'angry', mouth: 'flat' });
      kidCaught(s, c, G, {}, { eyes: 'open', brows: 'raised', mouth: 'flat', sweat: false });
      mumStand(s, c, { armL: [8, 8, 0], armR: [8, 8, 0] }, { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
      pickleStand(s, c, { armL: [8, 8, 0], armR: [8, 8, 0] }, { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
    } },
  // 16 ─ the whole town nods. And lights up, one nose after another.
  { id: 'nod', dur: 2.45, focus: 'mayor', music: 'panic', cuts: 2,
    shots: [reverse, reverseLow],
    sfx: [...CROWD.map((n, j) => ({ at: NOD0 + j * NODSTEP, name: 'plink', note: j % 8, gain: 0.7 })), { at: NOD0, name: 'buzz', gain: 0.8, note: 2 }, { at: NOD0 + 0.55, name: 'buzz', gain: 0.9, note: 4 }, { at: NOD0 + 1.1, name: 'buzz', gain: 1, note: 6 }, { at: NOD0 + 1.15, name: 'siren', gain: 0.5 }],
    act(s, c) { finale(s, c); } },
  // 17 ─ up over the roofs: a town full of little red lights. Burn out to white → loops into "I didn't do it!"
  { id: 'town', dur: 2.3, focus: [-11.8, 1, -1.5], cuts: 1,
    shots: [high],
    sfx: [{ at: 0.05, name: 'rumble', gain: 0.7 }, { at: 0.1, name: 'shimmer', gain: 0.7 }, { at: 0.4, name: 'buzz', gain: 1, note: 6 }, { at: 1.5, name: 'boom', gain: 0.8 }, { at: -0.3, name: 'shimmer', gain: 0.6 }],
    act(s, c) { finale(s, c); } },
];
function finale(s, c) {
  const done = c.id === 'town' || c.t > NOD0 + 1.2;
  ballIn(s.girl.at(G[0], G[1], 14), s).pose({ armL: [30, 8, 0], armR: done ? [-8, 30, 0] : [8, 8, 0], head: [8, 0, 0] }).expr(done ? { eyes: 'half', brows: 'neutral', mouth: 'flat' } : { eyes: 'open', brows: 'raised', mouth: 'flat' });
  s.kid.at(K[0], K[1], FK).pose({ ...HANG, head: [8, sin(c.T * 4) * 30, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
  mumStand(s, c, { armL: [8, 8, 0], armR: [8, 8, 0] }, { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
  pickleStand(s, c, { armL: [8, 8, 0], armR: [8, 8, 0] }, { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
}
