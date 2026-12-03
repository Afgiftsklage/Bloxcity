// DEC02 — "In This Town, When the BELL Rings, Don't Move"  (town universe, the square at dusk; ~49 s, no title card)
// The council's pick for 2 Dec 2026 (project files: council/2026-12-02-in-this-town-top-two-verdict.md).
// One ring: everybody freezes and It walks the square and turns whoever moves to stone. Two rings: It has to freeze. Nobody ever reached the rope.
// Stage space: x right, y up, z toward the viewer. The square is x -7..7, z -19.5..-4.7, the fountain is at (0, -10) r 2.4, so the story plays in the strip z -7.5..-5 in front of it.
// World state (where It is, who is stone, how far the bell swings) is a pure function of the absolute time, read from the timeline (globalThis.BT.timeline) so frames render in any order.
import { seg, smooth, easeOut, backOut, lerp, sat, rad, clamp, wobble } from '../../web/src/engine/util.js';
import { TOWN_SET, townDusk } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 45], y: [0.05, 40], z: [-30, 25] } };
const STATUES = ['baker', 'mayor', 'postie', 'florist', 'grandpa', 'teen', 'officer', 'jogger'];          // taken long ago: grey from frame 0
const LIVING = ['dad', 'mum', 'fishmonger', 'artist', 'boss', 'kid_backpack', 'kid_afro', 'builder'];      // frozen, but alive: only their eyes move
export const characters = { kid: TOWN_CAST.kid_cap, poppy: TOWN_CAST.kid_pigtails, grandma: TOWN_CAST.grandma, pickle: TOWN_CAST.pickle, ...Object.fromEntries([...STATUES, ...LIVING].map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 70) => clamp(wrap(faceTo(pos, target) - facing), -max, max);
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const bump = (u, d = 0.25) => u > 0 && u < d ? sin(u / d * PI) : 0;

// ---- blocking marks [x, z]
const NP = [[0.3, -6.0], [0.98, -5.95], [1.65, -5.9], [2.33, -5.82], [3.0, -5.75]];       // the narrator: one step per hiccup
const HANG = [3.82, -5.56];                                                               // where he hangs on the rope
const POPPY = [-1.4, -6.1], GRAN = [-0.55, -6.3], PICKLE = [-4.2, -5.6];
const BELL = [5.1, -5.6], KNOT = [4.04, -5.6];        // the square has benches at (±3.6, -7.3) and (2.6, -7.0): everything stays clear of them
const IT_PATH = [[7.0, -6.6], [4.4, -6.7], [3.2, -6.25], [1.7, -6.45], [0.6, -7.1], [-2.6, -7.2]];   // hook + 'takes': behind the bell, then right behind the kids
const IT_TAKE = [-3.4, -6.05], IT_FAR = [-5.4, -7.3];
const IT_HOPS = [IT_FAR, [-4.7, -6.6], [-3.9, -6.25], [-3.3, -6.25], [-2.85, -6.3]], IT_END = [-2.5, -6.35];
const KID2 = [-2.22, -5.45], POP2 = [-2.78, -5.5];                                          // the last scene: the two of them in front of the statue
const HW = [0.4, 1.75, 3.05, 4.25];                                                       // 'watch': when Poppy hiccups (s into the beat)
const SPOT = {                                                                           // [x, z, facing]
  baker: [-5.9, -5.4, 20], mayor: [6.0, -8.3, -25], postie: [-3.2, -10.6, 60], florist: [4.6, -10.0, -20], grandpa: [-6.2, -11.8, 30], teen: [4.8, -11.6, -30], officer: [-4.4, -13.0, 10], jogger: [3.6, -13.6, -20],
  dad: [4.9, -9.2, -20], mum: [-6.4, -8.6, 40], fishmonger: [2.9, -9.2, -10], artist: [-6.5, -6.6, 30], boss: [5.6, -10.6, -30], kid_backpack: [4.5, -7.9, -30], kid_afro: [-6.0, -9.6, 50], builder: [6.4, -12.2, -30],
  pickle: [...PICKLE, 10],
};
// what each of them was doing when the bell rang (or when It got them)
const POSE = {
  baker: { armR: [124, -30, 0], head: [-4, 0, 6] }, mayor: { armR: [0, 150, 0], head: [10, -20, 0], torso: [-4, 0, 0] }, postie: { legL: 34, legR: -30, armL: [-40, 6, 0], armR: [44, 6, 0], torso: [12, 0, 0] },
  florist: { armL: [10, 42, 40], armR: [10, 42, 40], head: [0, 0, 9] }, grandpa: { armR: [86, 6, 0], torso: [5, -8, 0] }, teen: { armR: [100, -20, 30], head: [-18, 0, 0] }, officer: { armR: [150, 10, 0], armL: [8, 20, 0] },
  jogger: { legL: -34, legR: 38, armL: [50, 6, 0], armR: [-44, 6, 0], torso: [14, 0, 0] },
  dad: { armR: [0, 150, 0], armL: [6, 8, 0], head: [4, 0, 6] }, mum: { armR: [120, -10, 30], armL: [6, 8, 0], head: [6, 0, 0] }, fishmonger: { legL: 26, legR: -26, armL: [-24, 6, 0], armR: [24, 6, 0], torso: [5, 0, 0] },
  artist: { legR: 46, armL: [0, 72, 0], armR: [0, 72, 0] }, boss: { armL: [72, -22, 40], head: [-16, 12, 0] }, kid_backpack: { armL: [0, 150, 0], armR: [0, 150, 0], legL: 30 }, kid_afro: { armR: [124, -30, 0] },
  builder: { torso: [38, 0, 0], armL: [70, 0, 0], armR: [70, 0, 0], head: [20, 0, 0] }, pickle: { armL: [30, 14, 0], armR: [30, 14, 0], head: [4, 0, 0] },
};
const STATUE_FACE = { baker: { eyes: 'closed', brows: 'raised', mouth: 'flat' }, mayor: { eyes: 'happy', brows: 'raised', mouth: 'grin' } };

// ---- event times (absolute seconds), from the timeline
function ev(s) {
  if (s.ev) return s.ev;
  const tl = globalThis.BT.timeline, B = Object.fromEntries(tl.beats.map(b => [b.id, b])), st = id => B[id].start;
  const w = (id, word, off = 0) => st(id) + (B[id].words.find(x => x.text.toLowerCase().replace(/[^a-z0-9]/g, '') === word)?.start ?? 0) + off;
  const e = { B, st, hookEnd: B.hook.end, takesEnd: B.takes.end, sneeze: st('sneeze') + 0.55, lunge: st('touch') + 0.1, touch: st('touch') + 0.8, drift0: st('gags'), drift1: st('hiccups'),
    hic0: st('hiccups') + B.hiccups.vo + B.hiccups.vdur + 0.12, snap: st('snap') + 0.15, hw: HW.map(h => st('watch') + h), inch0: st('inch'),
    leap: w('jump', 'jumped', -0.08), stoneIt: w('moved', 'and'), alive: st('woke') + 0.15, miss: st('miss'), statue: st('statue'), freeze: w('statue', 'we'), hic9: st('sorry') + 0.25, eyesOn: st('eyes') + 0.3 };
  e.grab = e.leap + 0.36; e.bong2 = e.grab + 0.2; e.hics = [e.hic0, ...e.hw, e.hic9];
  e.wake = Object.fromEntries(STATUES.map((n, j) => [n, e.alive + 0.2 + j * 0.3])); e.wake.pickle = e.alive + 0.2 + STATUES.length * 0.3;
  return s.ev = e;
}
// how far the bell has swung (rad). Ring 1 was struck just before frame 0; ring 2 is the narrator hanging on the rope; ring 3 is the next evening.
function bellAngle(e, T) {
  const sw = (t0, A) => T < t0 ? 0 : A * sin(2 * PI * 0.6 * (T - t0)) * Math.exp(-0.32 * (T - t0));
  return 0.42 * cos(2 * PI * 0.6 * T) * Math.exp(-0.3 * T) + sw(e.grab, -0.5) + sw(e.freeze - 0.25, 0.42);
}
const ropeDrop = (e, T) => 1.06 * sin(bellAngle(e, T));                                  // how far the knot is above (+) or below (-) its rest height of 0.97 m

// ---- props (setup runs once)
const GREY = [0.56, 0.57, 0.6];
export async function setup(s, THREE) {
  townDusk(s, THREE);
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gl = new GLTFLoader(), [itG, bellG] = await Promise.all([gl.loadAsync('/models/lib/char_it.glb'), gl.loadAsync('/models/lib/prop_bell.glb')]);
  const add = (g, x, z, ry, sc = 1) => { g.scene.position.set(x, 0, z); g.scene.rotation.y = ry; g.scene.scale.setScalar(sc); s.scene.add(g.scene);
    g.scene.traverse(o => { s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: true }); if (o.isMesh) { o.castShadow = !/Eye|Pupil/.test(o.name); o.receiveShadow = true; } }); return n => g.scene.getObjectByName(n); };
  const b = add(bellG, BELL[0], BELL[1], PI); s.bell = { pivot: b('BellPivot'), rope: b('BellRopePivot'), clapper: b('BellClapperPivot') };
  const i = add(itG, 0, 0, 0, 0.85);
  s.it = { root: itG.scene, body: i('ItBody'), head: i('ItHead'), eyeL: i('ItEyeL'), eyeR: i('ItEyeR'), armL: i('ItArmL'), armR: i('ItArmR'), foreL: i('ItForeL'), foreR: i('ItForeR'), handL: i('ItHandL'), handR: i('ItHandR'), jaw: i('ItJaw'), pupL: i('ItPupilL'), pupR: i('ItPupilR'), mats: [],
    tatters: Array.from({ length: 10 }, (_, j) => i('ItTatter' + j)), cape: Array.from({ length: 5 }, (_, j) => i('ItCape' + j)),
    fingers: ['L', 'R'].flatMap(sd => Array.from({ length: 5 }, (_, j) => ({ sd, j, a: i('ItFinger' + sd + j), b: i('ItFingerTip' + sd + j) }))) };
  const seen = new Set(); itG.scene.traverse(o => { if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); s.it.mats.push({ m: o.material, c: o.material.color.clone(), r: o.material.roughness, eye: o.material.name === 'iteyes', mouth: o.material.name === 'itmouth' }); } });
  s.it.glow = s.addLight('point', { color: '#bfe9ff', distance: 5, parent: s.it.head, pos: [0, 0.33, 0.55] });
  // every townsperson can turn to stone: remember their colours
  s.stoneM = {};
  for (const n of ALL) { const list = s.stoneM[n] = [], got = new Set();
    s[n].group.traverse(o => { if (o.isMesh && o.material && !got.has(o.material)) { got.add(o.material); list.push({ m: o.material, c: o.material.color.clone(), r: o.material.roughness }); } }); }
  // a ball that is still rolling when everybody has stopped, and the bee the mayor waved at
  const ball = s.ball = s.prim('group', []); s.prim('sphere', [0.11], { color: '#e23b3b', rough: 0.35, parent: ball }); s.prim('cyl', [0.1115, 0.1115, 0.04], { color: '#ffffff', rough: 0.4, parent: ball, rot: [0.5, 0, 0.4], cast: false });
  const bee = s.bee = s.prim('group', [], { visible: false }); s.prim('sphere', [0.022], { color: '#ffcf1f', emissive: '#ffb300', ei: 0.6, parent: bee, cast: false }); s.prim('sphere', [0.016], { color: '#1a1408', parent: bee, pos: [0, 0, -0.02], cast: false });
  s.fills = [[-0.4, 1.9, -4.3], [-4.2, 1.9, -3.8], [4.0, 2.0, -3.4]].map(p => s.addLight('point', { color: '#ffe0bd', distance: 9, pos: p }));
  s.dust = Array.from({ length: 10 }, () => s.prim('sphere', [0.05], { color: '#c9c9cf', rough: 1, cast: false, visible: false }));
}

// ---- stone
function stoneOf(e, n, T) {
  if (STATUES.includes(n)) return 1 - smooth(seg(T, e.wake[n], e.wake[n] + 0.3));
  if (n === 'pickle') return smooth(seg(T, e.touch, e.touch + 0.5)) * (1 - smooth(seg(T, e.wake.pickle, e.wake.pickle + 0.3)));
  return 0;
}
function paint(list, k) { for (const o of list) { o.m.color.setRGB(lerp(o.c.r, GREY[0], k), lerp(o.c.g, GREY[1], k), lerp(o.c.b, GREY[2], k)); o.m.roughness = lerp(o.r, 0.95, k); } }

// ---- It
function itState(e, c) {
  const T = c.T, alive = T < e.stoneIt + 0.45, Tm = Math.min(T, e.stoneIt + 0.45);      // once the stone has it, nothing moves any more
  let p, face, hy = 0, hp = 0.08, lean = 0.14, flare = 1;
  const br = 0.07 * sin(Tm * 1.9);                                                      // mantis arms: elbows bent, claws hanging in front, never quite still
  let aL = [-0.38 + br, -1.1 - br], aR = [-0.38 - br, -1.1 + br];
  const tn = Math.floor(Tm / 0.75), tf = Tm / 0.75 - tn, hsh = n => { const x = sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x) - 0.5; };
  let roll = lerp(hsh(tn - 1), hsh(tn), easeOut(tf / 0.14)) * 0.55;                    // the head twitches from one tilt to the next, like a bird's
  let jaw = 0.1 + 0.06 * Math.max(0, sin(Tm * 17)) * (sin(Tm * 2.3) > 0.3 ? 1 : 0), eyeN = 0.78, spread = 0.06, curl = 0.4, wig = 0.12, grow = 1, stretch = 1;
  const scan = sin(Tm * 1.6) * 0.7;
  if (T < e.takesEnd) {                                                                 // gliding through the frozen square, looking for somebody who moves
    const tot = life.pathLength(IT_PATH), d0 = life.pathLength(IT_PATH.slice(0, 5)), d = T < e.hookEnd ? d0 * (T / e.hookEnd) : lerp(d0, tot, smooth(seg(T, e.hookEnd, e.takesEnd)));
    const a = life.along(IT_PATH, d, 0.9); p = [a.x, a.z]; face = a.heading; hy = scan; lean = 0.2; eyeN = 0.66;
  } else if (T < e.lunge) { p = IT_PATH[5]; face = -90; const k = life.spring(T - e.sneeze - 0.12, 14, 7); hy = lerp(scan * 0.5, rad(yawTo(p, face, PICKLE)), sat(k)); flare = 1 + 0.6 * sat(k); const q = sat(k); eyeN = lerp(0.78, 1.3, q); jaw = lerp(jaw, 0.6, q); spread = 0.5 * q; roll = lerp(roll, 0.38, q); curl = lerp(0.4, 0.05, q); grow = 1 + 0.05 * q; }
  else if (T < e.drift0) {                                                              // the take: one lunge, one finger
    const k = easeOut(seg(T, e.lunge, e.lunge + 0.5)); p = mix2(IT_PATH[5], IT_TAKE, k); face = lerp(-90, faceTo(IT_TAKE, PICKLE), k);
    const r = smooth(seg(T, e.lunge + 0.2, e.touch)) * (1 - 0.6 * smooth(seg(T, e.touch + 0.5, e.touch + 1.0))); aR = [lerp(aR[0], -1.25, r), lerp(aR[1], -0.25, r)]; lean = 0.14 + 0.2 * r; hp = 0.08 + 0.25 * r; flare = 1.5; stretch = 1 + 0.14 * sin(k * PI); const got = smooth(seg(T, e.touch, e.touch + 0.3)); jaw = lerp(0.85, 0.28, got); eyeN = lerp(1.2, 0.6, got); spread = 0.35 * (1 - got); curl = lerp(0.05, 0.5, got); roll = 0.3 * got; wig = 0.04;
  } else if (T < e.snap) {                                                              // drifting away, its back to us
    const k = smooth(seg(T, e.drift0, e.drift1)); p = mix2(IT_TAKE, IT_FAR, k); face = lerp(faceTo(IT_TAKE, PICKLE), faceTo(IT_TAKE, IT_FAR), smooth(seg(T, e.drift0, e.drift0 + 1.2))); hy = scan;
  } else if (T < e.hw[0] + 0.08) { p = IT_FAR; const k = life.spring(T - e.snap, 12, 6); face = lerp(faceTo(IT_TAKE, IT_FAR), faceTo(IT_FAR, POPPY) - 360, smooth(seg(T, e.snap, e.snap + 0.32))); hy = (1 - sat(k)) * 1.2; flare = 1 + 0.8 * sat(k); lean = 0.14 + 0.1 * sat(k); hp = 0.2; const q = sat(k), o = 1 - 0.5 * smooth(seg(T, e.snap + 0.5, e.snap + 0.9)); eyeN = lerp(0.78, 1.35, q); jaw = lerp(jaw, 0.8 * o, q); spread = 0.75 * q * o; roll = lerp(roll, -0.42, q); curl = lerp(0.4, 0.02, q); grow = 1 + 0.07 * q; }
  else if (T < e.inch0) {                                                               // one hop closer per hiccup
    let j = 0; while (j < 3 && T >= e.hw[j + 1] + 0.08) j++;
    const k = easeOut(seg(T, e.hw[j] + 0.08, e.hw[j] + 0.58)); p = mix2(IT_HOPS[j], IT_HOPS[j + 1], k); face = faceTo(p, POPPY); hp = 0.22; lean = 0.08 + 0.12 * sin(k * PI);
    const still = seg(T, e.hw[j] + 0.7, e.hw[j] + 1.1); hy = sin(Tm * 2.3) * 0.25 * still; flare = 1.3; lean = 0.16 + 0.16 * sin(k * PI); stretch = 1 + 0.15 * sin(k * PI);
    const near = (j + k) / 4; aR = [-0.45 - 0.3 * near + br, -1.0 + 0.35 * near]; aL = [-0.45 - 0.2 * near - br, -1.05 + 0.2 * near]; eyeN = 0.6; jaw = 0.18 + 0.3 * still + 0.5 * sin(k * PI) * (k < 1 ? 1 : 0); roll = (j % 2 ? 0.4 : -0.4) * smooth(seg(T, e.hw[j] + 0.45, e.hw[j] + 0.6)); wig = 0.3; curl = 0.3; spread = 0.12 + 0.3 * sin(k * PI);
  } else {                                                                              // an inch from her … and then the second ring
    const k = smooth(seg(T, e.inch0, e.inch0 + 0.9)), fl = alive ? life.spring(Tm - e.bong2 - 0.05, 13, 5) : 1, f = Math.max(0, fl);
    p = mix2(IT_HOPS[4], IT_END, k); face = faceTo(p, POPPY) + 10 * f; lean = lerp(0.1 + 0.2 * k, -0.12, f); hp = lerp(0.22 + 0.16 * k, -0.05, f); hy = f * 0.2;
    const tr = sin(Tm * 31) * 0.012 * k * (1 - f);
    aR = [lerp(-0.75 - 0.13 * k + tr, -2.35, f), lerp(-0.65 + 0.23 * k, -0.9, f)]; aL = [lerp(-0.65, -1.9, f), lerp(-0.85, -1.35, f)]; flare = 1.2 + 0.3 * f;
    grow = 1 + 0.1 * k; jaw = lerp(0.2 + 0.75 * k, 1, f); eyeN = lerp(0.6, 1.4, f); roll = lerp(0.3 * sin(Tm * 1.7), -0.35, f); wig = 0.35 * (1 - f); curl = lerp(0.22, 0.6, f); spread = 0.18 + 0.4 * f;
  }
  const stone = smooth(seg(T, e.stoneIt, e.stoneIt + 1.1));
  let eyes = 6 * flare * (1 - smooth(seg(T, e.stoneIt + 0.3, e.stoneIt + 1.25)));
  if (T > e.stoneIt + 0.3 && T < e.stoneIt + 1.25) eyes *= 0.55 + 0.45 * sin(T * 47);
  if (T >= e.eyesOn) { const u = T - e.eyesOn; eyes = 1.4 * (u < 0.08 ? 1 : u < 0.16 ? 0.1 : u < 0.26 ? 1 : u < 0.32 ? 0.2 : 1.15); }
  return { p, face, hy, hp, lean, aL, aR, stone, eyes, roll, jaw, eyeN, spread, curl, wig, grow, stretch, Tm, bob: alive ? 0.035 * sin(Tm * 2.1) : 0.035 * sin((e.stoneIt + 0.45) * 2.1), sway: alive ? 0.03 * sin(Tm * 1.3) : 0, blink: alive && (Tm % 3.7) < 0.09 };
}
function applyIt(s, st) {
  const it = s.it, T = st.Tm, live = 1 - st.stone;
  it.root.position.set(st.p[0], 0, st.p[1]); it.root.rotation.y = rad(st.face); it.root.scale.setScalar(0.85 * st.grow);
  it.body.rotation.set(st.lean, 0, st.sway); it.body.position.y += st.bob; it.body.scale.y = st.stretch; it.head.rotation.set(st.hp, st.hy, st.roll, 'YXZ');
  it.jaw.rotation.x = 0.04 + 0.62 * st.jaw;
  it.armL.rotation.set(st.aL[0], 0, 0.06 + st.spread); it.foreL.rotation.x = st.aL[1]; it.armR.rotation.set(st.aR[0], 0, -0.06 - st.spread); it.foreR.rotation.x = st.aR[1];
  it.eyeL.scale.y = it.eyeR.scale.y = st.blink ? 0.12 : st.eyeN;
  it.pupL.position.x = it.pupR.position.x = clamp(-st.hy * 0.05, -0.035, 0.035);
  for (const f of it.fingers) { const cu = st.curl + st.wig * sin(T * 8.5 + f.j * 0.9 + (f.sd === 'L' ? 0 : 2)); f.a.rotateX(-cu * (f.j === 4 ? 0.6 : 1)); f.b.rotateX(-cu * 1.1); }
  // cloth: the cape and the torn strips trail behind when it moves and never hang quite still
  const sp = Math.min(1, (st.speed ?? 0) / 2.2);
  it.cape.forEach((o, j) => { o.rotateX(0.16 + 0.75 * sp + (0.07 + 0.1 * sp) * sin(T * 4.3 + j * 1.3)); o.rotateZ(0.06 * sin(T * 2.9 + j)); });
  it.tatters.forEach((o, j) => { o.rotateX(0.1 + 0.3 * sp + (0.06 + 0.1 * sp) * sin(T * 3.7 + j * 2.1)); o.rotateY(0.1 * sin(T * 2.2 + j * 1.7)); });
  for (const o of it.mats) {
    if (o.eye || o.mouth) { const lit = Math.min(1, st.eyes / 2); o.m.color.setRGB(lerp(0.45, o.c.r, lit), lerp(0.46, o.c.g, lit), lerp(0.5, o.c.b, lit)); o.m.emissiveIntensity = o.eye ? st.eyes : Math.min(2.4, 0.4 * st.eyes); }
    else { const g = o.m.name === 'itcloak' ? 0.8 : o.m.name === 'itpupil' ? 0.55 : 1; o.m.color.setRGB(lerp(o.c.r, GREY[0] * g, st.stone), lerp(o.c.g, GREY[1] * g, st.stone), lerp(o.c.b, GREY[2] * g, st.stone)); o.m.roughness = lerp(o.r, 0.95, st.stone); if (o.m.name === 'itclaw') o.m.emissiveIntensity = 0.25 * live; }
  }
  it.glow.intensity = 0.5 * st.eyes;
}

// ---- everybody (base runs before each beat's act)
const frozenEyes = (pos, facing, target, T, seed = 0) => [clamp(-wrap(faceTo(pos, target) - facing) / 55, -1, 1), 0.1 + 0.05 * sin(T * 23 + seed)];
export function base(s, c) {
  const e = ev(s), T = c.T, it = s.itS = itState(e, c); { const b = itState(e, { T: T - 0.1 }); it.speed = Math.hypot(it.p[0] - b.p[0], it.p[1] - b.p[1]) / 0.1; } applyIt(s, it);
  // the bell
  const a = bellAngle(e, T); s.bell.pivot.rotation.z = a; s.bell.rope.rotation.z = -a; s.bell.clapper.rotation.z = -1.5 * bellAngle(e, T - 0.14);
  // light: cold while It walks, warm once it is stone
  const warm = smooth(seg(T, e.stoneIt + 0.6, e.stoneIt + 1.6)) * (T >= e.eyesOn ? 0.55 : 1);
  s.key.intensity = lerp(1.7, 2.5, warm); s.hemi.intensity = lerp(0.36, 0.5, warm); s.renderer.toneMappingExposure = lerp(0.8, 0.9, warm);
  s.fills.forEach((l, j) => { l.intensity = [11, 9, 9][j]; });
  life.townAmbient(s, T, { wind: 0, hour: 17.6 });
  // the ball: still rolling in the first seconds
  const bd = 2.6 * (1 - Math.exp(-T * 0.9)); s.ball.position.set(2.5 - bd, 0.275, -5.35 + 0.05 * bd); s.ball.rotation.z = bd / 0.11;
  s.bee.visible = false; for (const d of s.dust) d.visible = false;
  // stone people
  for (const n of ALL) paint(s.stoneM[n], stoneOf(e, n, T));
  const Tf = T >= e.freeze ? e.freeze : T, again = T >= e.freeze;                       // the last evening: everybody stops where they are
  for (const n of [...STATUES, ...LIVING, 'pickle']) {
    const ch = s[n], sp = SPOT[n], st = stoneOf(e, n, T), isStatue = STATUES.includes(n) || n === 'pickle', up = isStatue ? e.wake[n] : e.alive + 0.3 * ch.seed;
    if (T < up) {                                                                       // frozen (or stone)
      ch.at(sp[0], sp[1], sp[2]).pose({ ...POSE[n], auto: { idle: 0, blink: false, talk: 0 } });
      if (n === 'artist') ch.pose({ torso: [0, 0, 3 * sin(T * 2.2) + 1.5 * sin(T * 13)] });                        // on one leg, and it is getting hard
      if (isStatue && st > 0.5) ch.expr(STATUE_FACE[n] ?? { eyes: 'wide', brows: 'raised', mouth: 'o' });
      else ch.expr({ eyes: 'wide', brows: 'worried', mouth: n === 'kid_afro' ? 'o' : 'flat', sweat: n === 'artist' || n === 'dad', look: frozenEyes(sp, sp[2], it.p, T, ch.seed * 9) });
      continue;
    }
    // alive again
    if (T >= e.statue && WALK[n]) { const [path, speed, gait] = WALK[n], d = life.travel(Tf, e.statue - 2.5, speed, { accel: 0.4 }) % life.pathLength(path); life.walk(ch, path, d, Tf, { gait }); }
    else { ch.at(sp[0], sp[1], T >= e.statue ? faceTo(sp, IT_END) : sp[2]); life.idle(ch, Tf, { mood: 'happy' }); life.react(ch, Tf, up + 0.05, 'jump'); life.react(ch, Tf, up + 0.5, 'cheer', { hold: T >= e.statue ? 0.2 : 2.6 }); }
    if (again) ch.pose({ auto: { idle: 0, blink: false, talk: 0 } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: frozenEyes([ch.group.position.x, ch.group.position.z], ch.group.rotation.y * 180 / PI, IT_END, T, ch.seed * 9) });
    else ch.expr({ eyes: T < up + 0.5 ? 'wide' : 'happy', brows: 'raised', mouth: T < up + 0.5 ? 'o' : 'grin' });
  }
  // a puff of dust where the stone takes somebody or lets them go
  const puff = (t0, x, y, z, r = 0.5) => { const u = T - t0; if (u < 0 || u > 0.7) return; s.dust.forEach((d, j) => { const an = j / s.dust.length * 2 * PI + t0; d.visible = true; d.position.set(x + cos(an) * r * easeOut(u / 0.7), y + 0.5 * sin(an * 3 + j) * r + 0.3 * u, z + sin(an) * r * easeOut(u / 0.7)); d.scale.setScalar((1 - u / 0.7) * 1.4); }); };
  puff(e.touch, PICKLE[0], 0.9, PICKLE[1]); puff(e.stoneIt + 0.2, it.p[0], 1.2, it.p[1], 0.8);
  for (const n of [...STATUES, 'pickle']) puff(e.wake[n], SPOT[n][0], 0.9, SPOT[n][1], 0.45);
  // the three in the middle: frozen by default, each beat's act adds to it
  kidBase(s, c, e); poppyBase(s, c, e); granBase(s, c, e);
}
const WALK = {   // the last scene: an ordinary evening on the square, until the bell
  fishmonger: [[[6.4, -5.3], [-6.4, -5.3]], 1.2, 'walk'], postie: [[[-6.6, -6.4], [-4.2, -7.6], [1.5, -7.3], [6.5, -7.0]], 1.35, 'brisk'], kid_afro: [[[-0.4, -5.0], [5.5, -5.0]], 1.8, 'skip'], jogger: [[[6.5, -8.3], [3.2, -7.9], [-6.5, -8.4]], 2.8, 'run'],
};
const STILL = { auto: { idle: 0, blink: false, talk: 0 } };
function kidBase(s, c, e) {
  const T = c.T, k = s.kid, it = s.itS;
  if (T >= e.statue) {                                                                  // in front of the statue, proud
    const fr = T >= e.freeze; k.at(KID2[0], KID2[1], -8).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [4, 0, 0] });
    if (fr) k.pose(STILL).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [-0.9 * smooth(seg(T, e.freeze + 0.9, e.freeze + 1.3)), 0] }); else { life.idle(k, T, { mood: 'happy' }); k.pose({ armL: [-8, 30, 0], armR: [-8, 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
    return;
  }
  if (T >= e.alive) { const d = smooth(seg(T, e.alive, e.alive + 0.3)); k.at(lerp(HANG[0], 3.4, d), lerp(HANG[1], -7.0, d), lerp(80, 0, d)); life.react(k, T, e.alive + 0.2, 'cheer', { hold: 3 }); k.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); return; }
  if (T >= e.grab) {                                                                    // hanging on the rope: up and down with the bell
    const dy = ropeDrop(e, T), lift = Math.max(0, 0.2 + dy), low = sat(-(0.2 + dy) / 0.3);
    k.at(HANG[0], HANG[1], 80, lift).pose({ armL: [lerp(168, 96, low), 4, 0], armR: [lerp(168, 96, low), 4, 0], legL: lift > 0 ? -14 + 10 * sin(T * 9) : 0, legR: lift > 0 ? 12 - 10 * sin(T * 9) : 0, head: [10, 30, 0], torso: [lift > 0 ? -6 : 8, 0, 0], ...STILL })
      .expr({ eyes: T < e.stoneIt ? 'closed' : 'wide', brows: 'worried', mouth: 'grit', look: [0.6, 0] });
    return;
  }
  if (T >= e.leap - 0.3) {                                                              // the run-up and the jump
    const u = seg(T, e.leap - 0.3, e.grab), p = mix2(NP[4], HANG, smooth(u)), air = seg(T, e.leap, e.grab);
    k.at(p[0], p[1], lerp(20, 80, smooth(u)), 0.3 * sin(air * PI) + 0.2 * air).pose({ armL: [lerp(30, 168, air), 6, 0], armR: [lerp(30, 168, air), 6, 0], legL: 40 * sin(u * 9), legR: -40 * sin(u * 9), torso: [16, 0, 0], head: [8, 0, 0], ...STILL }).expr({ eyes: 'wide', brows: 'angry', mouth: 'scream' });
    return;
  }
  // frozen; one sideways step on each hiccup, while It looks at Poppy
  let j = 0, u = 0; for (let i = 0; i < 4; i++) { const a = seg(T, e.hw[i] + 0.15, e.hw[i] + 0.47); if (a > 0) { j = i; u = a; } }
  const p = mix2(NP[j], NP[j + 1], smooth(u)), st = sin(u * PI), sgn = j % 2 ? -1 : 1, held = T > e.hw[0] ? 1 : 0;
  k.at(p[0], p[1], 22, 0.035 * st).pose({ armL: [6, 16 + 30 * held + 14 * st, 0], armR: [6, 16 + 30 * held + 14 * st, 0], legL: 26 * st * sgn, legR: -26 * st * sgn, torso: [4, 0, 5 * st * sgn], head: [4, 14, 0], ...STILL })
    .expr({ eyes: 'wide', brows: 'worried', mouth: st > 0.1 ? 'grit' : 'flat', sweat: held > 0, look: frozenEyes(p, 22, it.p, T, 1) });
}
function poppyBase(s, c, e) {
  const T = c.T, p = s.poppy, it = s.itS;
  let hic = 0; for (const h of e.hics) hic = Math.max(hic, bump(T - h, 0.26));
  if (T >= e.statue) {
    const fr = T >= e.freeze; p.at(POP2[0], POP2[1], 8);
    if (fr) p.pose({ armL: [6, 10, 0], armR: [6, 10, 0], head: [4 + 12 * hic, 0, 0], lift: 0.05 * hic, squash: 1 - 0.07 * hic, ...STILL }).expr({ eyes: T >= e.hic9 ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', look: [0.9 * smooth(seg(T, e.hic9 + 0.3, e.hic9 + 0.6)), 0] });
    else { life.idle(p, T, { mood: 'happy' }); life.react(p, T, e.statue + 0.3, 'wave', { hold: 2 }); p.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
    return;
  }
  if (T >= e.alive) { p.at(POPPY[0], POPPY[1], 0); life.react(p, T, e.alive + 0.1, 'jump'); life.react(p, T, e.alive + 0.6, 'cheer', { hold: 3 }); p.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); return; }
  const cover = backOut(seg(T, e.hic0 + 0.3, e.hic0 + 0.5)), tr = T > e.inch0 ? sin(T * 36) * 1.6 : 0;
  p.at(POPPY[0], POPPY[1], 0).pose({ armL: [lerp(6, 124, cover), lerp(10, -30, cover), 0], armR: [lerp(6, 124, cover), lerp(10, -30, cover), 0], head: [4 + 14 * hic, 0, 0], torso: [-4 * hic, 0, tr], lift: 0.05 * hic, squash: 1 - 0.07 * hic, ...STILL })
    .expr({ eyes: T > e.inch0 + 0.9 && T < e.stoneIt ? 'closed' : cover > 0.5 ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', sweat: cover > 0.5, look: frozenEyes(POPPY, 0, it.p, T, 2) });
}
function granBase(s, c, e) {
  const T = c.T, g = s.grandma, it = s.itS;
  if (T >= e.statue) { g.at(-0.6, -6.6, -50); if (T >= e.freeze) g.pose({ armL: [35, -18, 0], armR: [35, -18, 0], ...STILL }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat' }); else { life.idle(g, T, { mood: 'happy' }); g.expr({ eyes: 'happy', mouth: 'smile' }); } return; }
  if (T >= e.alive) { g.at(GRAN[0], GRAN[1], 0); life.react(g, T, e.alive + 0.4, 'cheer', { hold: 3, amount: 0.6 }); g.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); return; }
  g.at(GRAN[0], GRAN[1], 0).pose({ armL: [35, -18, 0], armR: [35, -18, 0], head: [2, 0, 0], ...STILL }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: frozenEyes(GRAN, 0, it.p, T, 3) });
}

// ---- cameras
const bellLow = { pos: [5.4, 0.55, -2.6], look: [4.85, 2.55, -5.6], fov: 58, focus: [5.1, 2.6, -5.6], dolly: [0, 0.12, -0.25] };          // under the bell: it swings against the sky, It glides past behind the frame
const three = { pos: [-0.55, 0.95, -2.5], look: [-0.55, 1.2, -6.2], fov: 62, focus: 'grandma' };                                           // the kids and grandma, frozen; whatever passes behind them is tall
const threeLow = { pos: [-0.55, 0.8, -2.3], look: [-0.55, 0.95, -6.2], fov: 58, focus: 'grandma' };
const itPass = { pos: [-0.9, 0.7, -4.0], look: [-1.3, 1.45, -7.0], fov: 60, focus: 'poppy' };
const takeCam = { pos: [-4.45, 1.2, -3.2], look: [-3.95, 1.3, -5.8], fov: 58, focus: 'pickle' };
const ropeCam = { pos: [3.1, 0.9, -3.9], look: [4.04, 1.15, -5.6], fov: 52, focus: [4.04, 0.97, -5.6] };
const snapCam = { pos: [-2.2, 1.3, -6.0], look: [-5.4, 1.85, -7.3], fov: 46, focus: [-5.4, 1.9, -7.3] };
const comeCam = { pos: [0.6, 0.9, -4.4], look: [-2.8, 1.3, -6.5], fov: 60, focus: 'poppy' };
const stepCam = { pos: [3.4, 0.45, -3.9], look: [1.6, 0.5, -5.9], fov: 55, focus: 'kid' };
const bothCam = { pos: [5.6, 3.4, -3.0], look: [0.4, 0.5, -6.2], fov: 62, focus: 'kid' };
const loomCam = { pos: [-0.7, 0.45, -4.8], look: [-2.15, 1.35, -6.2], fov: 60, focus: 'poppy' };
const jumpCam = { pos: [3.4, 0.7, -1.9], look: [4.1, 1.9, -5.5], fov: 62, focus: 'kid', shake: 0.3 };
const bellCU = { pos: [3.8, 1.5, -3.6], look: [5.0, 2.55, -5.6], fov: 50, focus: [5.1, 2.6, -5.6], shake: 0.8 };
const movedCam = { pos: [-0.95, 0.75, -3.95], look: [-2.25, 1.45, -6.25], fov: 58, focus: [-2.5, 1.7, -6.35] };
const itFace = { pos: [-0.55, 1.7, -5.25], look: [-2.47, 1.9, -6.3], fov: 40, focus: [-2.5, 1.9, -6.35] };
const squareHigh = { pos: [0.6, 6.4, -1.2], look: [0, 0.8, -9.5], fov: 62, focus: [0, 1, -8], dolly: [0, 0.6, 0.5] };
const statueCam = { pos: [-2.25, 0.55, -3.45], look: [-2.47, 1.45, -6.25], fov: 58, focus: [-2.5, 1.7, -6.35] };
const eveningCam = { pos: [0.8, 1.5, -2.4], look: [-0.8, 1.2, -6.6], fov: 64, focus: [-1, 1, -6] };
const twoKids = { pos: [-2.5, 0.7, -3.25], look: [-2.5, 0.72, -5.55], fov: 46, focus: 'poppy' };
const itEyes = { pos: [-0.55, 1.7, -5.25], look: [-2.47, 1.9, -6.3], fov: 30, focus: [-2.5, 1.9, -6.35], dolly: [-0.4, 0.03, -0.2] };

export const beats = [
  // 1 ─ HOOK: the bell is swinging, the square is frozen, something tall is walking through it
  { id: 'hook', line: 'L01', pad: [0.08, 0.22], cuts: 2, music: 'spooky',
    shots: [bellLow, three],
    sfx: [{ at: 0, name: 'bell', gain: 1 }, { at: 0.05, name: 'rumble', gain: 0.5 }, { at: 'w:dont', name: 'sting', gain: 0.4 }],
    act() {} },
  // 2 ─ "It takes whoever moves": it passes right behind Poppy
  { id: 'takes', line: 'L02', pad: [0.1, 0.2], cuts: 1,
    shots: [itPass],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.35 }, { at: 0.2, name: 'growl', gain: 0.5 }, { at: 'w:moves', name: 'boom', gain: 0.4 }],
    act() {} },
  // 3 ─ somebody has to sneeze
  { id: 'sneeze', dur: 1.1, focus: 'pickle',
    shots: [{ on: 'pickle', dist: 1.55, yaw: -14, pitch: 2, fov: 44 }],
    sfx: [{ at: 0.22, name: 'achoo', gain: 0.9 }, { at: 0.95, name: 'sting', gain: 0.5 }],
    act(s, c) {
      const hold = seg(c.t, 0, 0.5), out = bump(c.t - 0.52, 0.4), after = c.t > 0.9;
      s.pickle.pose({ head: [lerp(4, 22, hold) - 40 * out, 0, 0], torso: [-6 * hold + 18 * out, 0, 0], armL: [30 + 20 * out, 14, 0], armR: [30 + 20 * out, 14, 0] })
        .expr(after ? { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true, look: [0.8, 0] } : out > 0.1 ? { eyes: 'closed', brows: 'raised', mouth: 'scream' } : { eyes: 'wince', brows: 'worried', mouth: 'o', sweat: true });
    } },
  // 4 ─ the take: one finger, and he is stone
  { id: 'touch', dur: 1.6, focus: 'pickle',
    shots: [takeCam],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.6 }, { at: 0.08, name: 'growl', gain: 0.8 }, { at: 0.78, name: 'stone', gain: 0.9 }, { at: 0.8, name: 'boom', gain: 0.5 }],
    act(s, c) {
      const e = ev(s), got = c.T >= e.touch;
      s.pickle.pose({ head: [got ? 10 : 4, got ? -30 : -20 * seg(c.t, 0.2, 0.5), 0], torso: [got ? -8 : 0, 0, got ? 0 : sin(c.T * 38) * 1.5], armL: [got ? 60 : 30, got ? 40 : 14, 0], armR: [got ? 60 : 30, got ? 40 : 14, 0] })
        .expr({ eyes: 'shock', brows: 'worried', mouth: got ? 'scream' : 'o', sweat: !got, look: [0.9, 0.2] });
    } },
  // 5 ─ the statues: that is what happened to them
  { id: 'gags', line: 'L03', cuts: 2, music: 'sneak',
    shots: [{ on: 'baker', dist: 1.75, yaw: 12, pitch: 0, fov: 44 }, { on: 'mayor', dist: 1.85, yaw: -16, pitch: -4, fov: 46 }],
    sfx: [{ at: 'w:nose', name: 'pop', gain: 0.4 }, { at: 'w:bee', name: 'squeak', gain: 0.35 }],
    act(s, c) { const m = s.mayor.group.position; s.bee.visible = true; s.bee.position.set(m.x - 0.1 + 0.34 * cos(c.T * 7), 1.72 + 0.07 * sin(c.T * 11), m.z + 0.25 + 0.2 * sin(c.T * 7)); } },
  // 6 ─ Grandma, through her teeth: the loophole
  { id: 'grandma', line: 'L04', cuts: 2,
    shots: [{ on: 'grandma', dist: 1.5, yaw: -10, pitch: 0, fov: 44 }, threeLow],
    sfx: [{ at: 'w:two', name: 'plink', note: 2, gain: 0.6 }, { at: 'w:it', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const two = c.w('two');
      s.grandma.pose({ head: [2, c.t > two ? -16 : 14, 0], auto: { idle: 0, blink: false, talk: 0.3 } }).expr({ eyes: 'half', brows: 'worried', mouth: 'teeth', open: 0.18 * c.level('grandma'), look: [c.t > two ? 0.7 : -0.7, 0] });
      s.kid.expr({ look: [-0.9, 0] }); s.poppy.expr({ look: [0.9, 0] });
    } },
  // 7 ─ the rope. Nobody ever reached it.
  { id: 'rope', line: 'L05', pad: [0.1, 0.2], cuts: 1,
    shots: [ropeCam],
    sfx: [{ at: 'w:rope', name: 'creak', gain: 0.5 }],
    act(s, c) { s.kid.expr({ look: [0.9, 0] }); } },
  // 8 ─ and then: hiccups
  { id: 'hiccups', line: 'L06', pad: [0.1, 0.6], cuts: 2,
    shots: [{ on: 'poppy', dist: 0.95, yaw: 8, pitch: 2, fov: 44 }],
    sfx: [{ at: -0.48, name: 'hic', gain: 1 }, { at: -0.45, name: 'boing', gain: 0.3 }],
    act() {} },
  // 9 ─ It heard that
  { id: 'snap', dur: 1.05, focus: [-5.4, 1.9, -7.3],
    shots: [snapCam],
    sfx: [{ at: 0.13, name: 'whoosh', gain: 0.6 }, { at: 0.2, name: 'sting', gain: 0.8 }, { at: 0.18, name: 'growl', gain: 0.9 }],
    act() {} },
  // 10 ─ it can only watch one of us: a hop for It, a step for me
  { id: 'watch', line: 'L07', pad: [0.1, 0.7], cuts: 3, music: 'panic',
    shots: [comeCam, stepCam, bothCam],
    sfx: [...HW.flatMap(h => [{ at: h, name: 'hic', gain: 1 }, { at: h + 0.08, name: 'whoosh', gain: 0.45 }, { at: h + 0.3, name: 'step', gain: 0.9 }])],
    act() {} },
  // 11 ─ one inch
  { id: 'inch', line: 'L08', pad: [0.15, 0.3], cuts: 2,
    shots: [{ on: 'poppy', dist: 1.0, yaw: 24, pitch: 0, fov: 46 }, loomCam],
    sfx: [{ at: 0.1, name: 'rumble', gain: 0.6 }, { at: 0.15, name: 'growl', gain: 0.8 }, { at: 'w:inch', name: 'sting', gain: 0.45 }],
    act() {} },
  // 12 ─ "I JUMPED!"  → the second ring
  { id: 'jump', line: 'L09', pad: [0.15, 1.2], cuts: 2,
    shots: [jumpCam, bellCU],
    sfx: [{ at: 'w:jumped-0.05', name: 'whoosh', gain: 0.7 }, { at: 'w:jumped+0.28', name: 'creak', gain: 0.6 }, { at: 'w:jumped+0.48', name: 'bell', gain: 1 }, { at: 'w:jumped+0.5', name: 'boom', gain: 0.5 }],
    act() {} },
  // 13 ─ two rings, and it moved: the stone takes It
  { id: 'moved', line: 'L10', pad: [0.15, 0.55], cuts: 2, music: 'stop',
    shots: [movedCam, itFace],
    sfx: [{ at: 0.1, name: 'wah', gain: 0.35 }, { at: 'w:and', name: 'stone', gain: 1 }, { at: 'w:moved+0.5', name: 'powerdown', gain: 0.7 }, { at: 'w:moved+0.9', name: 'thud', gain: 0.8 }],
    act() {} },
  // 14 ─ every statue wakes up
  { id: 'woke', line: 'L11', pad: [0.2, 0.4], cuts: 2, music: 'comedy',
    shots: [{ on: 'baker', dist: 1.75, yaw: 12, pitch: 0, fov: 44, anchor: 0.05 }, squareHigh],
    sfx: [...STATUES.map((n, j) => ({ at: 0.35 + j * 0.3, name: 'pop', gain: 0.7 })), ...STATUES.map((n, j) => ({ at: 0.37 + j * 0.3, name: 'plink', note: j % 5, gain: 0.6 })), { at: 0.36, name: 'sparkle', gain: 0.5 }, { at: 1.9, name: 'sparkle', gain: 0.5 }],
    act() {} },
  // 15 ─ the man who sneezed
  { id: 'miss', line: 'L12', pad: [0.25, 0.3], cuts: 1,
    shots: [{ on: 'pickle', dist: 1.55, yaw: -10, pitch: 2, fov: 44 }],
    sfx: [{ at: 0.02, name: 'pop', gain: 0.6 }, { at: 'w:miss', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const e = ev(s); if (c.T < e.wake.pickle + 0.3) return;
      s.pickle.at(PICKLE[0], PICKLE[1], 10).pose({ armL: [10, 42, 40], armR: [10, 42, 40], head: [0, 26 * sin(c.t * 4.2), 0], torso: [0, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.6 * sin(c.t * 4.2), 0] });
    } },
  // 16 ─ now It is the town's only statue … and the bell still rings every evening
  { id: 'statue', line: 'L13', pad: [0.2, 0.3], cuts: 3,
    shots: [statueCam, eveningCam, twoKids],
    sfx: [{ at: 0.3, name: 'sparkle', gain: 0.4 }, { at: 'w:we-0.05', name: 'bell', gain: 0.9 }, { at: 'w:we', name: 'scratch', gain: 0.4 }, { at: 'w:just', name: 'plink', note: 0, gain: 0.5 }],
    music: 'button',
    act() {} },
  // 17 ─ hic.  "…Sorry."
  { id: 'sorry', line: 'L14', pad: [0.65, 0.15], cuts: 1, music: 'stop',
    shots: [twoKids],
    sfx: [{ at: 0.25, name: 'hic', gain: 1 }, { at: 0.27, name: 'boing', gain: 0.3 }],
    act(s, c) { if (c.level('poppy') > 0.05) s.poppy.expr({ mouth: 'teeth', open: 0.2 * c.level('poppy') }); } },
  // 18 ─ the statue's eyes come back on  → loops into the bell
  { id: 'eyes', dur: 1.0, focus: [-2.5, 1.9, -6.35],
    shots: [itEyes],
    sfx: [{ at: 0.28, name: 'buzz', gain: 0.5, note: 0 }, { at: 0.3, name: 'sting', gain: 0.9 }, { at: 0.32, name: 'rumble', gain: 0.8 }],
    act() {} },
];
