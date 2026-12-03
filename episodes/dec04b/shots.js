// DEC04B: "In This Town, Your Words Run Out"  (genre test 1 of 5; about 105 s; town set by day, 20 townspeople, an outside narrator + 3 short voices; no title card)
// Pure data + pose functions so the same file drives the renderer and tools/retime.mjs.
// Stage space (blender/library/town.py): x right, y up, z toward the viewer.  Main Street runs along x at z = 0.  The square is x -7..7, z -19.5..-4.7 with the fountain at (0, -10).
// New library props (blender/library/words_props.py -> lib/prop_words_pack.glb): the word counter over every head, megaphone, ear horn, scoreboard, tax desk.
// Every visible character gets a counter: tag(s, name, value) in a beat, or the story default from defVal().  A counter at 0 zips the mouth.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { seg, smooth, easeOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { TOWN_SET, townDay } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 45], y: [0.05, 40], z: [-30, 25] } };
const TOWN = ['grandma', 'baker', 'officer', 'postie', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'mum', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro', 'pickle', 'dad'];
export const characters = { kid: TOWN_CAST.kid_cap, girl: TOWN_CAST.kid_pigtails, mayor: TOWN_CAST.mayor, ...Object.fromEntries(TOWN.map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const hash = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// ---- the numbers.  GIVE = what each of them whispers to Poppy (together exactly 1,000: 39,000 + 1,000 = the mayor's 40,000)
const GIVE = { grandma: 7, baker: 55, officer: 71, postie: 64, grandpa: 58, builder: 59, florist: 66, teen: 43, jogger: 61, boss: 80, mum: 52, fishmonger: 47, artist: 68, kid_backpack: 44, kid_afro: 53, pickle: 73, dad: 99 };
const RUN = ['officer', 'postie', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'mum', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro'];      // "then EVERYBODY"
const ORDER = ['hook', 'gran', 'doris', 'wave', 'dad', 'whisper', 'thanks', 'mayor', 'speech', 'tax', 'rule', 'poppy', 'saving', 'newtax', 'dared', 'ear', 'every', 'tie', 'max', 'one', 'rule2', 'said', 'give', 'back', 'now', 'miss'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
function defVal(n, i) {
  if (i >= I.now) return Infinity;
  if (n === 'mayor') return i < I.speech ? 39983 : i < I.tax ? 39975 : i < I.newtax ? 40005 : i < I.rule2 ? 40000 : i < I.back ? 39995 : 0;
  if (n === 'girl') return i < I.tie ? 39000 : i < I.one ? 40000 : i < I.give ? 40001 : 39998;
  if (n === 'kid') return i < I.whisper ? 11 : i < I.one ? 1 : i < I.back ? 0 : 100;
  if (i >= I.back) return 100;
  if (n === 'grandma' && i < I.thanks) return i < I.gran ? 100 : 0;
  return i <= I.every ? GIVE[n] : 0;
}
const fmt = v => v === Infinity ? '∞' : Math.round(v).toLocaleString('en-US');
// a counter that steps at given times: returns [value, seconds since the last step]
const steps = (t, from, times, d = -1) => { let n = 0, last = -9; for (const x of times) if (t >= x) { n++; last = x; } return [from + d * n, t - last]; };

// ---- marks [x, z]
const JH = [-11.65, -3.6], BH = [-12.45, -3.6];                      // hook: the jogger and the baker in front of Pickle's window
const GR = [-3.0, -5.9], PT = [-2.25, -5.9], MK = [-2.3, -5.9];      // grandma, the postie she talks at, where Max stands to whisper
const DD = [4.4, -5.9];                                              // dad
const MY = [0, -19.75], MYY = 0.4;                                   // the mayor on the town hall steps
const DK = [-1.75, -17.5], MD = [-0.7, -17.7];                       // the word tax desk, the mayor behind it
const BD = [2.9, -18.3], BDS = 1.15;                                 // the scoreboard
const MS = [1.25, -17.4];                                            // the mayor next to his board
const PC = [2.9, -16.2], PCY = 0.4, SP = [1.72, -16.2];              // Poppy's crate, where you stand to whisper into her horn
const PI0 = [-0.6, -6.6];                                            // where we meet Poppy
// the town in front of the steps (faces the mayor)
const CM = { builder: [0.45, -16.4], grandma: [-0.6, -16.3], baker: [1.5, -16.5], officer: [-1.7, -16.5], kid_afro: [2.4, -16.2], postie: [-2.5, -15.5], grandpa: [-1.4, -15.4], florist: [-0.4, -15.5], teen: [0.7, -15.4],
  jogger: [1.7, -15.5], boss: [2.6, -15.4], mum: [-2.0, -14.6], dad: [-1.0, -14.5], kid: [-0.1, -14.7], fishmonger: [0.9, -14.6], artist: [1.9, -14.5], kid_backpack: [-2.9, -14.7], pickle: [2.9, -14.6] };
// the town around Poppy's crate (an arc on her left and in front; the lane to the camera stays open)
const CP = (() => { const o = {}, names = [...TOWN]; let k = 0;
  for (const [r, n, a0, a1] of [[2.7, 5, -18, 62], [3.55, 6, -14, 60], [4.4, 6, -10, 56]]) for (let j = 0; j < n; j++) { const a = rad(lerp(a0, a1, j / (n - 1))), nm = names[k++]; if (nm) o[nm] = [PC[0] - r * cos(a), PC[1] + r * sin(a)]; }
  return o; })();

// ---- cameras that are used more than once
const hookCam = { pos: [-12.05, 1.2, -0.6], look: [-12.05, 1.3, -3.6], fov: 55 };
const stepsWide = { pos: [0, 2.5, -12.6], look: [0, 1.5, -19.75], fov: 52 };                   // over the town to the mayor
const mayorCU = { pos: [0.8, 1.45, -17.6], look: [-0.13, 1.68, -19.75], fov: 50 };
const townRev = { pos: [0, 2.0, -18.9], look: [0, 1.0, -15.4], fov: 62 };                       // from the steps: the faces of the town
const boardCam = { pos: [2.9, 1.7, -10.3], look: [2.9, 2.3, -18.3], fov: 55 };
const boardCU = { pos: [2.9, 2.0, -12.3], look: [2.9, 2.5, -18.3], fov: 50 };
const hornTwo = { pos: [2.3, 1.45, -12.6], look: [2.3, 1.15, -16.2], fov: 50 };                 // Poppy on her crate, somebody at her horn, the board behind them
const poppyCU = { pos: [2.55, 1.3, -14.5], look: [2.9, 1.28, -16.2], fov: 42 };
const cpRev = { pos: [2.7, 1.9, -16.5], look: [-0.2, 0.95, -15.0], fov: 62 };                   // from the crate: the town around her

// ---- setup (runs once)
export async function setup(s, THREE) {
  townDay(s, THREE, {}); s.T3 = THREE;
  const gl = new GLTFLoader(), pack = (await gl.loadAsync('/models/lib/prop_words_pack.glb')).scene; s.wl = {}; pack.position.set(0, -50, 0); s.scene.add(pack); pack.updateMatrixWorld(true);
  pack.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (o.name) s.wl[o.name] = o; });
  const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return { cv, g: cv.getContext('2d'), tex, last: null }; };
  const plane = (c, w, h, parent, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false })); m.position.copy(pos); parent.add(m); return m; };
  // one counter per character
  s.tags = {};
  for (const n of ALL) {
    const root = s.wl.WordTag.clone(true), mat = s.wl.WordTagFrame.material.clone(), c = canvas(512, 174);
    root.traverse(o => { if (o.isMesh) { o.castShadow = false; if (o.material.name === 'tag_frame') o.material = mat; } });
    const lab = root.getObjectByName('WordTagLabel'); plane(c, 0.5, 0.17, root, lab.position); s.scene.add(root); root.visible = false;
    s.tags[n] = { root, mat, c };
  }
  // the scoreboard
  const sb = s.wl.Scoreboard; s.scene.attach(sb); sb.position.set(BD[0], 0, BD[1]); sb.rotation.set(0, 0, 0); sb.scale.setScalar(BDS);
  const hd = canvas(1024, 132); hd.g.fillStyle = '#E8B93B'; hd.g.fillRect(0, 0, 1024, 132); hd.g.fillStyle = '#3A2408'; hd.g.font = 'bold 84px "DejaVu Sans", sans-serif'; hd.g.textAlign = 'center'; hd.g.textBaseline = 'middle'; hd.g.fillText('MOST WORDS = MAYOR', 512, 70); hd.tex.needsUpdate = true;
  plane(hd, 3.1, 0.4, sb, sb.getObjectByName('ScoreHeader').position);
  s.rows = [1, 2].map(i => { const c = canvas(1024, 198); plane(c, 3.0, 0.58, sb, sb.getObjectByName('ScoreRow' + i).position); return c; });
  // the tax desk (only out in the mornings)
  const dk = s.desk = s.wl.TaxDesk; s.scene.attach(dk); dk.position.set(DK[0], 0, DK[1]); dk.rotation.set(0, 0, 0); dk.scale.setScalar(1);
  const sg = canvas(1024, 284); sg.g.fillStyle = '#F7EBCF'; sg.g.fillRect(0, 0, 1024, 284); sg.g.fillStyle = '#B5121B'; sg.g.font = 'bold 190px "DejaVu Sans", sans-serif'; sg.g.textAlign = 'center'; sg.g.textBaseline = 'middle'; sg.g.fillText('WORD TAX', 512, 152); sg.tex.needsUpdate = true;
  plane(sg, 1.3, 0.36, dk, dk.getObjectByName('TaxSign').position);
  s.mega = s.wl.Megaphone; s.scene.attach(s.mega); s.horn = s.wl.EarHorn; s.scene.attach(s.horn);
  s.crate = s.prim('box', [0.56, PCY, 0.56], { color: '#B9853F', rough: 0.8, pos: [PC[0], PCY / 2, PC[1]] }); s.prim('box', [0.6, 0.05, 0.6], { color: '#8a5a2b', parent: s.crate, pos: [0, 0.06, 0] });
  s.box = s.prim('box', [0.42, 0.32, 0.34], { color: '#C99A55', rough: 0.8 }); s.prim('box', [0.44, 0.05, 0.36], { color: '#8a5a2b', parent: s.box, pos: [0, 0.05, 0] });
  s.fill = s.addLight('point', { color: '#fff4e0', distance: 11 });
}

// ---- every frame, before the beat
const AT = {};
export function base(s, c) {
  const i = I[c.id], at = AT[c.id] ?? [0, -10];
  s.bi = i; s.want = {};
  for (const n of ALL) s[n].hide();
  life.townAmbient(s, c.T, { wind: 0.5, hour: 8.2 });
  s.fill.position.set(at[0], 2.0, at[1] + 3.2); s.fill.intensity = 5;
  s.desk.visible = c.id === 'tax'; s.mega.visible = false; s.horn.visible = false; s.box.visible = false; s.crate.visible = i >= I.ear && i <= I.back;
  if (i >= I.now) board(s, ['EVERYBODY', Infinity], ['', '']); else if (i > I.one) board(s, ['POPPY', defVal('girl', i), 'win'], ['MAYOR', defVal('mayor', i)]); else board(s, ['MAYOR', defVal('mayor', i)], i < I.saving ? ['BOSS', 80] : ['POPPY', defVal('girl', i)]);
}

// ---- helpers
const put = (s, n, x, z, f = 0, y = 0) => { s[n].group.visible = true; return s[n].at(x, z, f, y); };
// the counter over a head.  v = number | Infinity | null (hidden).  o: pop (seconds since it changed), big (scale factor)
const tag = (s, n, v, o = {}) => { s.want[n] = { v, ...o }; };
// after the beat: story defaults for everybody who is on, and a zip for everybody at zero
function settle(s) {
  for (const n of ALL) { if (!s[n].group.visible) continue; if (!(n in s.want)) s.want[n] = { v: defVal(n, s.bi) }; const v = s.want[n].v; if (v != null && v <= 0) s[n].expr({ mouth: 'zip' }); }
}
function drawTag(T, txt, col) {
  const { g, cv } = T.c; g.fillStyle = '#141B2E'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${txt === '∞' ? 200 : txt.length > 5 ? 128 : 150}px "DejaVu Sans", sans-serif`; g.fillText(txt, cv.width / 2, cv.height / 2 + (txt === '∞' ? 2 : 10)); T.c.tex.needsUpdate = true;
}
// after the camera is set: counters face the camera and grow with distance, so the number can always be read
export function post(s) {
  const V = s.T3.Vector3, cam = s.camera, p = new V();
  for (const n of ALL) {
    const T = s.tags[n], ch = s[n], w = s.want?.[n];
    if (!ch.group.visible || !w || w.v == null) { T.root.visible = false; continue; }
    const v = w.v, txt = fmt(v), col = v === Infinity ? '#39C97A' : v <= 0 ? '#F0453A' : v <= 10 ? '#F5B041' : v >= 1000 ? '#F7D154' : '#FFFFFF', key = txt + col;
    if (T.c.last !== key) { T.c.last = key; drawTag(T, txt, v <= 0 ? '#FF6B5E' : v === Infinity ? '#7CF0A8' : v >= 1000 ? '#FFE08A' : '#FFFFFF'); }
    T.mat.color.set(col); T.mat.emissive?.set(col); T.mat.emissiveIntensity = v >= 1000 || v <= 0 ? 0.35 : 0.12;
    ch.headPos(p); p.y += ch.headH * 0.5 * ch.scale + 0.07 + (n === 'mayor' ? 0.2 : n === 'baker' ? 0.24 : 0) + (w.up ?? 0);
    const d = p.distanceTo(cam.position), k = 0.62 * Math.min(2.5, Math.max(1, d / 3.4)) * (w.big ?? 1) * (w.pop != null && w.pop >= 0 ? 1 + 0.32 * Math.exp(-w.pop * 9) : 1);
    T.root.visible = true; T.root.position.copy(p); T.root.quaternion.copy(cam.quaternion); T.root.scale.setScalar(k);
  }
}
function board(s, r1, r2) {
  [r1, r2].forEach((r, i) => { const c = s.rows[i], key = r.join('|') + (r[2] ?? ''); if (c.last === key) return; c.last = key; const g = c.g, top = r[2] === 'win';
    g.fillStyle = top ? '#FFE9A8' : '#F7EBCF'; g.fillRect(0, 0, 1024, 198); g.textBaseline = 'middle'; g.fillStyle = '#B5121B'; g.font = 'bold 110px "DejaVu Sans", sans-serif'; g.textAlign = 'left'; if (r[0]) g.fillText(String(i + 1), 50, 108);
    g.fillStyle = '#2A2A33'; g.font = 'bold 88px "DejaVu Sans", sans-serif'; g.fillText(r[0], 150, 108); g.textAlign = 'right'; g.fillStyle = '#1F4D3A'; g.fillText(typeof r[1] === 'string' ? r[1] : fmt(r[1]), 985, 108); c.tex.needsUpdate = true; });
}
// somebody stands at p and looks at a point.  o: mood, ex, ly, re: [t0, kind, opts], f
function stand(s, c, n, p, look, o = {}) {
  const ch = put(s, n, p[0], p[1], o.f ?? faceTo(p, look), o.y ?? 0); life.idle(ch, c.T, { mood: o.mood ?? 'calm' });
  life.lookAt(ch, [look[0], o.ly ?? 1.2, look[1]], o.amt ?? 0.9);
  ch.expr({ eyes: 'open', brows: 'neutral', mouth: 'flat', ...(o.ex || {}) });
  if (o.re) life.react(ch, c.t, o.re[0], o.re[1], o.re[2] || {});
  return ch;
}
// a crowd from a table of marks.  o: look, ly, mood, ex | (n, j, h) => ex, re: [t0, kind, opts], skip, each(ch, n, j, h)
function crowd(s, c, marks, o = {}) {
  Object.entries(marks).forEach(([n, p], j) => {
    if (o.skip?.includes(n)) return; const h = hash(j + 1);
    const ch = stand(s, c, n, p, o.look, { mood: o.mood, ly: o.ly, ex: typeof o.ex === 'function' ? o.ex(n, j, h) : o.ex });
    if (o.re) life.react(ch, c.t, o.re[0] + 0.35 * h, o.re[1], { ...(o.re[2] || {}), amount: 0.75 + 0.5 * h });
    o.each?.(ch, n, j, h);
  });
}
// the megaphone in front of a face (the right arm holds it)
function megaphone(s, ch, lift = 0) {
  const g = ch.group, f = g.rotation.y, k = ch.scale / 1.32, fx = sin(f), fz = cos(f), rx = -cos(f), rz = sin(f);          // (rx, rz) = the character's right
  ch.pose({ armR: [112, 14, 0] });
  s.mega.visible = true; s.mega.scale.setScalar(0.85 * k); s.mega.rotation.set(-0.12 - lift, f, 0, 'YXZ');
  s.mega.position.set(g.position.x + rx * 0.3 * k + fx * 0.36 * k, g.position.y + ch.height - 0.42 * k, g.position.z + rz * 0.3 * k + fz * 0.36 * k);
}
// the ear horn at somebody's ear, the bell pointing to the side (dir = +1: toward +x, -1: toward -x).  Returns where the bell is.
function horn(s, ch, dir, sc = 1) {
  const g = ch.group, ear = [g.position.x + dir * 0.17 * ch.scale, g.position.y + ch.height - 0.16 * ch.scale, g.position.z];
  s.horn.visible = true; s.horn.scale.setScalar(sc); s.horn.rotation.set(0, dir * PI / 2, 0); s.horn.position.set(ear[0] + dir * 0.18 * sc, ear[1] - 0.05 * sc, ear[2]);
  ch.pose(dir > 0 ? { armL: [0, 96, 0] } : { armR: [0, 96, 0] });
  return [ear[0] + dir * 0.62 * sc, ear[1], ear[2]];
}
// lean in and whisper (k 0..1)
const whisper = (ch, k) => { ch.pose({ torso: [20 * k, 0, 0], head: [-10 * k, 0, 0], armL: [50 * k, 10, 0], armR: [50 * k, 10, 0] }); if (k > 0.4) ch.expr({ eyes: 'half', brows: 'raised', mouth: 'whisper' }); return ch; };
// walk a path and stand at its end.  Returns true once there.
function go(s, c, n, path, t0, speed, o = {}) {
  const tot = life.pathLength(path), d = life.travel(c.t, t0, speed, { accel: 0.3, stopAt: tot }), ch = put(s, n, 0, 0);
  if (d < tot - 0.02) { life.walk(ch, path, d, c.T, { gait: o.gait ?? 'walk', y: o.y ?? 0 }); return false; }
  const e = path.at(-1); ch.at(e[0], e[1], o.f ?? faceTo(path.at(-2), e), o.y ?? 0); life.idle(ch, c.T, {}); return true;
}
// Poppy on her crate with the horn at her ear
function poppy(s, c, o = {}) {
  const g = put(s, 'girl', PC[0], PC[1], 0, PCY); life.idle(g, c.T, {}); g.pose({ head: [0, 0, 6], ...(o.pose || {}) }).expr({ eyes: 'open', brows: 'raised', mouth: 'smile', ...(o.ex || {}) });
  if (o.horn !== false) horn(s, g, -1, 1); return g;
}
const mayorOn = (s, c, p, f, y = 0) => { const m = put(s, 'mayor', p[0], p[1], f, y); life.idle(m, c.T, {}); return m; };
// total on Poppy's counter while the town gives: list of [time, amount]
const total = (t, from, gifts) => from + gifts.reduce((a, [x, n]) => a + n * smooth(seg(t, x - 0.1, x + 0.25)), 0);
const lastGift = (t, gifts) => { let l = -9; for (const [x] of gifts) if (t >= x - 0.1) l = Math.max(l, x - 0.1); return t - l; };
// the line of people who run past the horn: runner j passes it at time T0 + j * gap
const LANE = [[-4.2, -13.7], [0.9, -15.9], SP, [2.05, -15.2], [1.0, -13.3], [-2.6, -11.9]], LPASS = life.pathLength(LANE.slice(0, 3)), LSPD = 3.1;
function runner(s, c, n, pass) {
  const d = LPASS + (c.t - pass) * LSPD, tot = life.pathLength(LANE); if (d <= 0 || d >= tot) return;
  const ch = put(s, n, 0, 0); life.walk(ch, LANE, d, c.T, { gait: 'run' }); const near = 1 - sat(Math.abs(d - LPASS) / 0.7), gone = c.t > pass;
  ch.pose({ torso: [14 + 10 * near, 0, 0] }).expr(gone ? { eyes: 'happy', brows: 'raised' } : { eyes: 'open', brows: 'angry', mouth: near > 0.3 ? 'whisper' : 'flat' });
  tag(s, n, gone ? 0 : GIVE[n], { pop: c.t - pass });
}

const B = [
  // 1 ─ HOOK: the rule, while a man runs out in the middle of a sentence
  { id: 'hook', line: 'L01', at: [-12, -3.6], music: 'play', pad: [0.06, 0.25], cutAt: ['w:run-0.05', 'w:and-0.1'],
    shots: [hookCam, { pos: [-12.25, 1.4, -2.0], look: [-11.7, 1.45, -3.6], fov: 42 }, { pos: [-9.6, 1.5, -0.3], look: [-12.3, 1.25, -3.5], fov: 60 }],
    sfx: [{ at: 0.45, name: 'tick', gain: 0.7 }, { at: 1.15, name: 'tick', gain: 0.7 }, { at: 1.85, name: 'tick', gain: 0.8 }, { at: 2.55, name: 'powerdown', gain: 0.6 }, { at: 2.6, name: 'slide', gain: 0.7 }, { at: 2.85, name: 'click', gain: 0.8 }, { at: 'w:sound', name: 'cricket', gain: 0.35 }],
    act(s, c) {
      const [v, since] = steps(c.t, 4, [0.45, 1.15, 1.85, 2.55]), out = v <= 0;
      const j = put(s, 'jogger', JH[0], JH[1], -52), b = put(s, 'baker', BH[0], BH[1], 52);
      life.idle(j, c.T, { mood: out ? 'nervous' : 'happy' }); life.lookAt(j, [BH[0], 1.3, BH[1]], 1); life.talkGesture(j, c.T * 1.3, 0.9, 'both');
      j.expr(out ? { eyes: since < 1.2 ? 'shock' : 'sad', brows: 'worried' } : { eyes: 'happy', brows: 'raised', mouth: 'smile', open: 0.25 + 0.4 * Math.abs(sin(c.T * 10)) });
      if (out) { const pt = backOut(sat((since - 0.5) / 0.3)); j.pose({ armR: [118 * pt, -8, 20 * pt], head: [0, 0, 0] }); }      // points at his own mouth
      life.idle(b, c.T, {}); life.lookAt(b, [JH[0], 1.35, JH[1]], 1); b.expr({ eyes: 'open', brows: out ? 'skeptic' : 'raised', mouth: out ? 'flat' : 'smile' });
      if (out) life.react(b, c.t, 3.2, 'shrug', { stay: true }); else life.react(b, c.t + 2, 0, 'nod', {});
      tag(s, 'jogger', v, { pop: since }); tag(s, 'baker', 88);
      put(s, 'florist', 0, 0); life.stroll(s.florist, c.T + 4, [[-17, -4.55], [-7, -4.55]], { speed: 1.1 }); tag(s, 'florist', 74);
      stand(s, c, 'teen', [-14.4, -3.8], [-12, -3], { ex: { eyes: 'half', mouth: 'flat' }, mood: 'bored' }); tag(s, 'teen', 12);
    } },
  // 2 ─ Grandma's done by BREAKFAST: her counter races down while she talks at the postie
  { id: 'gran', line: 'L02', at: [-2.6, -5.9], pad: [0.08, 0.05], cuts: 1,
    shots: [{ pos: [-2.62, 1.2, -3.2], look: [-2.62, 1.1, -5.9], fov: 56 }],
    sfx: [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.1].map(at => ({ at, name: 'tick', gain: 0.45 })),
    act(s, c) { granTalk(s, c, Math.round(lerp(97, 17, sat(c.t / c.dur))), 0); } },
  // 3 ─ Grandma, in the middle of a story about Doris ... and she is out
  { id: 'doris', line: 'L03', at: [-2.6, -5.9], pad: [0.0, 0.75], cutAt: ['w:hat+0.5'], focus: 'grandma',
    shots: [{ pos: [-2.62, 1.2, -3.2], look: [-2.62, 1.1, -5.9], fov: 56 }, { pos: [-2.55, 1.2, -4.2], look: [-3.0, 1.25, -5.9], fov: 42 }],
    sfx: [{ at: 3.95, name: 'powerdown', gain: 0.6 }, { at: 4.0, name: 'slide', gain: 0.7 }, { at: 4.2, name: 'click', gain: 0.8 }, { at: 4.35, name: 'wah', gain: 0.4 }],
    act(s, c) { const left = 16 - c.words.filter(w => c.t >= w.start).length; granTalk(s, c, c.t > 3.9 ? 0 : Math.max(1, left), c.t - 3.9); } },
  // 4 ─ nobody says hello.  They WAVE.
  { id: 'wave', line: 'L04', at: [-5.5, -3.2], pad: [0.08, 0.3], cutAt: ['w:they-0.1'],
    shots: [{ pos: [-5.5, 1.3, 0.4], look: [-5.5, 1.2, -3.2], fov: 55 }, { pos: [5.5, 1.3, 0.3], look: [5.5, 1.15, -3.3], fov: 55 }],
    sfx: [{ at: 0.5, name: 'whoosh', gain: 0.35 }, { at: 'w:wave', name: 'whoosh', gain: 0.5 }, { at: 'w:wave+0.15', name: 'whoosh', gain: 0.5 }, { at: 'w:wave+0.3', name: 'whoosh', gain: 0.5 }],
    act(s, c) {
      if (c.t < c.w('they') - 0.1) {
        put(s, 'officer', 0, 0); life.walk(s.officer, [[-8.6, -3.5], [-2, -3.5]], life.travel(c.t, -1.6, 1.3), c.T, { gait: 'walk' }); put(s, 'builder', 0, 0); life.walk(s.builder, [[-2.9, -2.8], [-9, -2.8]], life.travel(c.t, -1.5, 1.3), c.T, { gait: 'walk' });
        for (const n of ['officer', 'builder']) { life.react(s[n], c.t, 0.35, 'wave', { stay: true }); s[n].expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' }); }
        tag(s, 'officer', 100); tag(s, 'builder', 96);
      } else [['mum', 4.75, 91], ['kid_afro', 5.5, 100], ['fishmonger', 6.25, 83]].forEach(([n, x, v], j) => {
        const ch = stand(s, c, n, [x, -3.3], [5.5, 3], { f: 0, ex: { eyes: 'happy', brows: 'raised', mouth: 'smile' } }); life.react(ch, c.t, c.w('wave') + j * 0.15, 'wave', { stay: true }); tag(s, n, v); });
    } },
  // 5 ─ Dad saves his for EMERGENCIES: the crate lands on his foot, and it costs him exactly one
  { id: 'dad', line: 'L05', at: DD, pad: [0.08, 1.05], cutAt: ['w:emergencies+0.42'],
    shots: [{ pos: [4.4, 1.15, -2.5], look: [4.4, 0.85, -5.9], fov: 50 }, { pos: [4.75, 1.4, -4.3], look: [4.4, 1.38, -5.9], fov: 42 }],
    sfx: [{ at: 'w:emergencies+0.15', name: 'whoosh', gain: 0.5 }, { at: 'w:emergencies+0.36', name: 'thud', gain: 1 }, { at: 'w:emergencies+0.4', name: 'crash', gain: 0.45 }, { at: 'w:emergencies+1.35', name: 'blip', gain: 0.7 }, { at: 'w:emergencies+1.4', name: 'tick', gain: 0.8 }],
    act(s, c) {
      const u = c.t - c.w('emergencies') - 0.15, fall = sat(u / 0.22), hit = u - 0.22, ow = hit - 0.95;
      const d = put(s, 'dad', DD[0], DD[1], 0); life.idle(d, c.T, {});
      if (u < 0) d.pose({ armL: [62, 4, 0], armR: [62, 4, 0], torso: [-6, 0, 0] }).expr({ eyes: 'open', brows: 'neutral', mouth: 'smile' });
      else { const hop = hit > 0 ? Math.abs(sin(hit * 9)) * Math.exp(-hit * 1.5) : 0; d.pose({ armL: [30 + 60 * hop, 30, 0], armR: [30 + 60 * hop, 30, 0], lift: 0.1 * hop, legR: hit > 0 ? 34 : 0, torso: [hit > 0 ? 10 : 0, 0, 0] })
        .expr(ow > 0 && ow < 0.45 ? { eyes: 'wince', brows: 'worried', mouth: 'o', open: 0.5 } : { eyes: hit > 0 ? 'wince' : 'shock', brows: 'worried', mouth: 'wobble', sweat: hit > 0 }); }
      s.box.visible = true; s.box.position.set(DD[0], lerp(0.72, 0.17, fall * fall), DD[1] + lerp(0.34, 0.3, fall)); s.box.rotation.set(0, 0, hit > 0 ? 0.12 : 0);
      tag(s, 'dad', ow > 0 ? 99 : 100, { pop: ow });
      stand(s, c, 'kid', [3.45, -6.2], DD, { ex: u > 0 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth' } : { eyes: 'open', mouth: 'smile' } });
    } },
  // 6 ─ but you can GIVE words away: Max whispers ten of his into Grandma's ear
  { id: 'whisper', line: 'L06', at: [-2.6, -5.9], pad: [0.08, 0.3], cutAt: ['w:just-0.1'],
    shots: [{ pos: [-2.65, 1.1, -3.1], look: [-2.65, 0.95, -5.9], fov: 52 }, { pos: [-2.65, 1.15, -3.9], look: [-2.65, 1.05, -5.9], fov: 50 }],
    sfx: [2.55, 2.67, 2.79, 2.91, 3.03, 3.15, 3.27, 3.39, 3.51, 3.63].map((at, i) => ({ at, name: 'plink', note: i, gain: 0.55 })).concat([{ at: 3.75, name: 'slide', gain: 0.6 }, { at: 3.9, name: 'pop', gain: 0.8 }, { at: 3.95, name: 'sparkle', gain: 0.6 }]),
    act(s, c) {
      const T0 = 2.5, n = Math.round(10 * sat((c.t - T0) / 1.15)), k = smooth(seg(c.t, T0 - 0.5, T0)) * (1 - smooth(seg(c.t, 3.8, 4.2)));
      const g = put(s, 'grandma', GR[0], GR[1], 60); life.idle(g, c.T, {}); g.pose({ torso: [16 * k, 0, 10 * k], head: [0, 20 * k, 10 * k] }).expr(n >= 10 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: k > 0.5 ? 'wide' : 'sad', brows: k > 0.5 ? 'raised' : 'sad' });
      go(s, c, 'kid', [[-1.2, -5.2], MK], 0.1, 1.5, { f: -90 }); if (c.t > 1.5) { s.kid.at(MK[0], MK[1], -90); life.lookAt(s.kid, [GR[0], 1.2, GR[1]], 1); s.kid.pose({ torso: [-6 * k, 0, 0], head: [22 * k, 0, 0], armR: [80 * k, 30, 0] }).expr(k > 0.5 ? { eyes: 'half', brows: 'raised', mouth: 'whisper' } : { eyes: 'open', brows: 'raised', mouth: 'smile' }); }
      tag(s, 'kid', 11 - n, { pop: n > 0 && n < 10 ? 0.05 : -1 }); tag(s, 'grandma', n, { pop: n > 0 && n < 10 ? 0.05 : c.t - T0 - 1.15 });
    } },
  // 7 ─ Grandma: "Thank you, dear."  (three of the ten, gone)
  { id: 'thanks', line: 'L07', at: [-2.6, -5.9], pad: [0.05, 0.55], cuts: 1, focus: 'grandma',
    shots: [{ pos: [-2.65, 1.15, -3.9], look: [-2.65, 1.05, -5.9], fov: 50 }],
    sfx: [{ at: 0.05, name: 'tick', gain: 0.7 }, { at: 0.7, name: 'tick', gain: 0.7 }, { at: 0.87, name: 'tick', gain: 0.7 }, { at: 1.25, name: 'wah', gain: 0.35 }],
    act(s, c) {
      const [v, since] = steps(c.t, 10, c.words.map(w => w.start));
      const g = put(s, 'grandma', GR[0], GR[1], 70); life.idle(g, c.T, { mood: 'happy' }); life.lookAt(g, [MK[0], 0.8, MK[1]], 1); life.talkGesture(g, c.T, 0.6); g.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const k = put(s, 'kid', MK[0], MK[1], -90); life.idle(k, c.T, {}); life.lookAt(k, [GR[0], 1.25, GR[1]], 1); k.expr({ eyes: c.t > 1.0 ? 'half' : 'open', brows: c.t > 1.0 ? 'skeptic' : 'raised', mouth: c.t > 1.0 ? 'flat' : 'smile' }); life.react(k, c.t, 1.15, 'facepalm', { stay: true });
      tag(s, 'grandma', v, { pop: since }); tag(s, 'kid', 1);
    } },
  // 8 ─ the mayor has FORTY THOUSAND
  { id: 'mayor', line: 'L08', at: [0, -18.5], music: 'march', pad: [0.08, 0.3], cutAt: ['w:forty-0.1'],
    shots: [stepsWide, mayorCU],
    sfx: [{ at: 0.1, name: 'boom', gain: 0.5 }, { at: 'w:forty', name: 'kaching', gain: 0.8 }, { at: 'w:forty+0.1', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      const m = mayorOn(s, c, MY, 0, MYY); m.pose({ torso: [-8, 0, 0], armL: [0, 40, 0], head: [8, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' }); megaphone(s, m);
      tag(s, 'mayor', 39983, { big: c.t > c.w('forty') - 0.1 ? 1.25 : 1.1, pop: c.t - c.w('forty') });
      crowd(s, c, CM, { look: MY, ly: 1.8, mood: 'bored', ex: (n, j) => ({ eyes: j % 3 ? 'half' : 'open', brows: 'neutral', mouth: 'flat' }) });
    } },
  // 9 ─ the mayor wastes eight of them on a good morning
  { id: 'speech', line: 'L09', at: [0, -18.5], pad: [0.05, 0.2], cutAt: ['w:what-0.15', 'w:monumental-0.1'], focus: 'mayor',
    shots: [mayorCU, townRev, { pos: [1.45, 1.3, -18.3], look: [0, 1.75, -19.75], fov: 50 }],
    sfx: [],
    act(s, c) {
      const [v, since] = steps(c.t, 39983, c.words.map(w => w.start));
      const m = mayorOn(s, c, MY, 0, MYY); life.talkGesture(m, c.T, 0.9, 'L'); m.pose({ torso: [-8, 0, 0], armL: [20 + 30 * Math.abs(sin(c.t * 2.6)), 60, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); megaphone(s, m, 0.1);
      tag(s, 'mayor', v, { big: 1.2, pop: since });
      crowd(s, c, CM, { look: MY, ly: 1.8, mood: 'bored', ex: (n, j) => ({ eyes: j % 2 ? 'half' : 'squint', brows: j % 3 ? 'angry' : 'skeptic', mouth: 'flat' }) });
    } },
  // 10 ─ every morning the whole town pays his WORD TAX: ten each, whispered into his ear horn
  { id: 'tax', line: 'L10', at: [-0.4, -17.4], pad: [0.08, 0.45], cutAt: ['w:word-0.1'],
    shots: [{ pos: [-0.95, 1.7, -12.5], look: [-0.95, 1.2, -17.6], fov: 60 }, { pos: [0.2, 1.45, -15.5], look: [-0.5, 1.5, -17.7], fov: 46 }],
    sfx: [0.75, 2.0, 3.25].flatMap(at => [{ at, name: 'kaching', gain: 0.7 }, { at: at - 0.2, name: 'tick', gain: 0.5 }, { at: at - 0.1, name: 'tick', gain: 0.5 }]),
    act(s, c) {
      const PAY = [0.75, 2.0, 3.25], Q = ['baker', 'florist', 'grandpa', 'teen'], X0 = 0.68, Z = MD[1];
      const m = mayorOn(s, c, MD, 0); horn(s, m, 1, 1.25); const paid = PAY.filter(x => c.t >= x).length, lastP = Math.max(-9, ...PAY.filter(x => c.t >= x));
      m.pose({ head: [0, 0, -8], torso: [0, 0, -5] }).expr({ eyes: 'happy', brows: 'raised', mouth: c.t - lastP < 0.5 ? 'grin' : 'smirk' });
      tag(s, 'mayor', 39975 + 10 * paid, { big: 1.15, pop: c.t - lastP });
      Q.forEach((n, j) => {
        const path = [[X0 + 0.78 * j, Z], [X0, Z], [1.0, -16.4], [2.6, -13.6]], adv = PAY.slice(0, j).reduce((a, x) => a + 0.78 * smooth(seg(c.t, x + 0.3, x + 0.8)), 0), mine = PAY[j] ?? 99;
        const out = life.travel(c.t, mine + 0.3, 1.5), d = adv + out, moving = Math.max(out > 0 ? 1 : 0, ...PAY.slice(0, j).map(x => sin(sat((c.t - x - 0.3) / 0.5) * PI)));
        const ch = put(s, n, 0, 0); life.walk(ch, path, d, c.T, { gait: 'walk', moving });
        if (out <= 0) { ch.group.rotation.y = rad(-90); if (moving < 0.1) life.idle(ch, c.T, { mood: 'bored' }); }
        const k = j < PAY.length ? smooth(seg(c.t, mine - 0.6, mine - 0.2)) * (1 - smooth(seg(c.t, mine + 0.1, mine + 0.3))) : 0; if (k > 0) whisper(ch, k);
        ch.expr(k > 0.4 ? {} : { eyes: 'half', brows: c.t > mine ? 'sad' : 'angry', mouth: 'frown' });
        tag(s, n, GIVE[n] + (c.t >= mine ? 0 : 10), { pop: c.t - mine });
      });
    } },
  // 11 ─ the town rule: most words is MAYOR.  He wrote it himself.
  { id: 'rule', line: 'L11', at: [2.6, -17.6], pad: [0.08, 0.3], cutAt: ['w:he-0.1'],
    shots: [boardCam, { pos: [1.75, 1.35, -15.6], look: [1.3, 1.42, -17.4], fov: 44 }],
    sfx: [{ at: 'w:most', name: 'ding', gain: 0.5 }, { at: 'w:mayor', name: 'kaching', gain: 0.6 }, { at: 'w:himself', name: 'squeak', gain: 0.5 }],
    act(s, c) {
      const m = mayorOn(s, c, MS, 8), he = c.t - c.w('he'); m.pose({ armL: [0, 30, 0], armR: he > 0 ? [100, -20, 40] : [30, 110, 0], torso: [-8, 0, 0] }).expr({ eyes: he > 0.5 ? 'happy' : 'half', brows: 'raised', mouth: 'smirk' });
      tag(s, 'mayor', 40005);
      stand(s, c, 'boss', [3.9, -16.6], BD, { ly: 2.3, ex: { eyes: 'half', brows: 'angry', mouth: 'frown' } }); stand(s, c, 'artist', [4.7, -16.3], BD, { ly: 2.3, ex: { eyes: 'half', brows: 'sad', mouth: 'frown' } });
    } },
  // 12 ─ Max's little sister, Poppy.  She hasn't said a word in a YEAR.  (close: we do not see her counter yet)
  { id: 'poppy', line: 'L12', at: PI0, music: 'soft', pad: [0.08, 0.25], cutAt: ['w:she-0.15', 'w:year-0.2'],
    shots: [{ pos: [-0.2, 0.8, -5.25], look: [-0.6, 0.74, -6.6], fov: 40 }, { pos: [-0.58, 0.8, -6.15], look: [-0.58, 0.86, -4.7], fov: 62 }, { pos: [-0.85, 0.8, -5.4], look: [-0.6, 0.74, -6.6], fov: 38 }],
    sfx: [{ at: 'w:poppy', name: 'plink', note: 4, gain: 0.5 }, { at: 'w:year', name: 'cricket', gain: 0.3 }],
    act(s, c) {
      const g = put(s, 'girl', PI0[0], PI0[1], 10); life.idle(g, c.T, {}); g.expr({ eyes: 'open', brows: 'neutral', mouth: 'flat' }); tag(s, 'girl', null);
      const yr = c.t - c.w('year'); if (yr > 0) { life.react(g, c.t, c.w('year'), 'shrug', { stay: true }); g.expr({ eyes: 'half', mouth: 'smirk' }); }
      for (const [n, p, v] of [['kid_backpack', [-0.87, -4.7], 62], ['kid_afro', [-0.3, -4.65], 70]]) { const k = stand(s, c, n, p, PI0, { ly: 0.8, ex: { eyes: 'open', brows: 'raised', mouth: 'smile', open: 0.2 + 0.4 * Math.abs(sin(c.T * 9 + p[0])) } }); life.talkGesture(k, c.T, 0.7); tag(s, n, v - Math.floor(c.t * 1.5)); }
    } },
  // 13 ─ everyone thinks she's shy.  She's not.  She's SAVING.
  { id: 'saving', line: 'L13', at: PI0, pad: [0.05, 0.75], cutAt: ['w:saving-0.12'],
    shots: [{ pos: [-0.85, 0.8, -5.4], look: [-0.6, 0.74, -6.6], fov: 38 }, { pos: [-0.45, 0.5, -4.7], look: [-0.6, 1.02, -6.6], fov: 46 }],
    sfx: [{ at: 'w:saving', name: 'kaching', gain: 0.9 }, { at: 'w:saving+0.05', name: 'sparkle', gain: 0.7 }, { at: 'w:saving+0.1', name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      const sv = c.t - c.w('saving') + 0.12, g = put(s, 'girl', PI0[0], PI0[1], 10); life.idle(g, c.T, {});
      g.expr(c.t > 2.0 ? { eyes: 'half', brows: 'raised', mouth: 'smirk' } : { eyes: 'open', brows: 'neutral', mouth: 'flat' }); if (sv > 0) g.pose({ armL: [0, 0, 0], armR: [0, 0, 0], torso: [-5, 0, 0] });
      tag(s, 'girl', sv > 0 ? 39000 : null, { big: 1.5, pop: sv - 0.12 });
    } },
  // 14 ─ the mayor: "New tax!  FIFTY words!  EACH!"
  { id: 'newtax', line: 'L14', at: [0, -18.5], music: 'march', pad: [0.08, 0.3], cutAt: ['w:fifty-0.15', 'w:each-0.15'], focus: 'mayor',
    shots: [mayorCU, townRev, { pos: [1.1, 1.2, -17.3], look: [0, 1.75, -19.75], fov: 46, shake: 0.4 }],
    sfx: [{ at: 0.05, name: 'siren', gain: 0.3 }, { at: 'w:fifty', name: 'sting', gain: 0.5 }, { at: 'w:each', name: 'boom', gain: 0.7 }],
    act(s, c) {
      const [v, since] = steps(c.t, 40005, c.words.map(w => w.start));
      const m = mayorOn(s, c, MY, 0, MYY); m.pose({ torso: [-10, 0, 0], armL: [0, 150 * backOut(sat((c.t - c.w('each')) / 0.25)), 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'grin' }); megaphone(s, m, 0.15);
      tag(s, 'mayor', v, { big: 1.2, pop: since });
      crowd(s, c, CM, { look: MY, ly: 1.8, mood: 'nervous', re: [c.w('fifty'), 'gasp', { stay: true }], ex: { eyes: 'open', brows: 'worried', mouth: 'flat' } });
    } },
  // 15 ─ nobody dared complain.  Complaining costs WORDS.  (the builder starts to, looks up at his counter, and thinks again)
  { id: 'dared', line: 'L15', at: [0.4, -16.4], pad: [0.08, 0.3], cutAt: ['w:complaining-0.1'],
    shots: [townRev, { pos: [0.2, 1.45, -17.9], look: [0.45, 1.42, -16.4], fov: 44 }],
    sfx: [{ at: 'w:costs', name: 'blip', gain: 0.5 }, { at: 'w:words', name: 'squeak', gain: 0.4 }],
    act(s, c) {
      crowd(s, c, CM, { look: MY, ly: 1.8, mood: 'nervous', ex: { eyes: 'sad', brows: 'worried', mouth: 'frown' } });
      const b = s.builder, up = smooth(seg(c.t, 0.4, 0.75)), cost = c.w('costs'), dn = smooth(seg(c.t, cost + 0.35, cost + 0.8)), lk = smooth(seg(c.t, cost - 0.1, cost + 0.15)) * (1 - smooth(seg(c.t, cost + 0.9, cost + 1.2)));
      b.pose({ armR: [110 * up * (1 - dn), 0, 0], head: [34 * lk, 0, 0], torso: [6 * up * (1 - dn), 0, 0] }).expr(dn > 0.5 ? { eyes: 'half', brows: 'worried', mouth: 'flat' } : lk > 0.5 ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : up > 0.3 ? { eyes: 'angry', brows: 'angry', mouth: 'teeth', open: 0.5 } : {});
    } },
  // 16 ─ so Poppy pointed at her EAR  (she has the mayor's own ear horn)
  { id: 'ear', line: 'L16', at: PC, music: 'heist', pad: [0.08, 0.35], cutAt: ['w:pointed+0.25'],
    shots: [{ pos: [2.4, 1.5, -13.0], look: [2.6, 1.2, -16.2], fov: 52 }, poppyCU],
    sfx: [{ at: 0.3, name: 'boing', gain: 0.5 }, { at: 0.55, name: 'thud', gain: 0.5 }, { at: 'w:ear', name: 'plink', note: 5, gain: 0.7 }, { at: 'w:ear+0.1', name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      const hop = sat((c.t - 0.2) / 0.38), up = c.t > 0.58, hk = backOut(sat((c.t - 0.9) / 0.3));
      if (!up) { const g = put(s, 'girl', lerp(PC[0] + 0.65, PC[0], hop), PC[1], -60 + 60 * hop, PCY * hop + 0.35 * sin(hop * PI)); g.pose({ armL: [0, 60, 0], armR: [0, 60, 0], legL: -20, legR: 20 }).expr({ eyes: 'open', brows: 'angry', mouth: 'flat' }); }
      else { const g = poppy(s, c, { horn: hk > 0.5, ex: { eyes: 'open', brows: 'angry', mouth: 'smirk' } }); if (hk <= 0.5) g.pose({ armR: [0, 96 * hk * 2, 0] }); }
      tag(s, 'girl', 39000, { big: 1.15 });
      crowd(s, c, CP, { look: PC, ly: 1.3, re: [1.2, 'turn', { to: PC }], ex: (n, j) => ({ eyes: 'open', brows: j % 2 ? 'raised' : 'skeptic', mouth: 'flat' }) });
      mayorOn(s, c, MS, 60).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
    } },
  // 17 ─ Grandma went first.  Then the baker.  Then EVERYBODY.
  { id: 'every', line: 'L17', at: PC, pad: [0.08, 1.45], cutAt: ['w:then-0.12', 'w:everybody-0.1', 'w:everybody+1.3'],
    shots: [hornTwo, { pos: [2.3, 1.4, -13.3], look: [2.3, 1.2, -16.2], fov: 50 }, { pos: [1.5, 3.0, -11.6], look: [2.0, 0.9, -15.9], fov: 58 }, { pos: [2.75, 1.5, -13.9], look: [2.9, 1.75, -16.4], fov: 46 }],
    sfx: [{ at: 1.2, name: 'plink', note: 0, gain: 0.6 }, { at: 1.45, name: 'slide', gain: 0.5 }, { at: 2.75, name: 'kaching', gain: 0.6 }, { at: 3.0, name: 'slide', gain: 0.5 }]
      .concat(RUN.map((n, j) => ({ at: 3.45 + j * 0.17, name: 'plink', note: j, gain: 0.6 })), RUN.filter((n, j) => j % 3 === 0).map((n, j) => ({ at: 3.5 + j * 0.51, name: 'kaching', gain: 0.4 })), [0, 1, 2, 3, 4, 5, 6, 7].map(j => ({ at: 3.3 + j * 0.28, name: 'step', gain: 0.5 }))),
    act(s, c) {
      const TG = 1.2, TB = 2.75, T0 = 3.45, gifts = [[TG, 7], [TB, 55], ...RUN.map((n, j) => [T0 + j * 0.17, GIVE[n]])], ev = c.t >= c.w('everybody') - 0.1;
      poppy(s, c, { ex: { eyes: ev ? 'wide' : 'open', brows: 'raised', mouth: ev ? 'grin' : 'smile' } }); tag(s, 'girl', total(c.t, 39000, gifts), { big: 1.15, pop: lastGift(c.t, gifts) });
      board(s, ['MAYOR', 40000], ['POPPY', total(c.t, 39000, gifts)]);
      // grandma shuffles up, whispers her seven, steps back
      if (!ev) {
        if (c.t < TG + 0.45) { const there = go(s, c, 'grandma', [[0.5, -15.5], SP], -1.3, 1.1, { f: 90, gait: 'shuffle' }); if (there) whisper(s.grandma, smooth(seg(c.t, TG - 0.5, TG - 0.15))); }
        else { put(s, 'grandma', 0, 0); life.walk(s.grandma, [SP, [1.1, -17.1], [0.4, -17.3]], life.travel(c.t, TG + 0.45, 1.3), c.T, { gait: 'shuffle' }); s.grandma.expr({ eyes: 'happy', brows: 'raised' }); }
        tag(s, 'grandma', c.t >= TG ? 0 : 7, { pop: c.t - TG });
        if (c.t > TG + 0.5) { const there = go(s, c, 'baker', [[-0.6, -15.0], SP], TG + 0.2, 2.2, { f: 90, gait: 'brisk' }); if (there) whisper(s.baker, smooth(seg(c.t, TB - 0.45, TB - 0.15))); tag(s, 'baker', c.t >= TB ? 0 : 55, { pop: c.t - TB }); }
      } else {
        stand(s, c, 'grandma', [0.5, -17.3], PC, { ex: { eyes: 'happy', brows: 'raised' } }); stand(s, c, 'baker', [-0.4, -17.0], PC, { ex: { eyes: 'happy', brows: 'raised' } }); tag(s, 'grandma', 0); tag(s, 'baker', 0);
        RUN.forEach((n, j) => runner(s, c, n, T0 + j * 0.17));
      }
      mayorOn(s, c, MS, 60).expr(ev ? { eyes: 'wide', brows: 'worried', mouth: 'teeth' } : { eyes: 'half', brows: 'skeptic', mouth: 'flat' }); tag(s, 'mayor', 40000);
    } },
  // 18 ─ forty thousand.  A TIE.  And the whole town was EMPTY.
  { id: 'tie', line: 'L18', at: PC, pad: [0.05, 0.35], cutAt: ['w:a-0.2', 'w:and-0.15'],
    shots: [{ pos: [2.75, 1.5, -13.9], look: [2.9, 1.75, -16.4], fov: 46 }, boardCam, cpRev],
    sfx: [{ at: 0.3, name: 'plink', note: 5, gain: 0.6 }, { at: 0.95, name: 'plink', note: 7, gain: 0.7 }, { at: 1.2, name: 'ding', gain: 0.8 }, { at: 'w:tie', name: 'sting', gain: 0.5 }, { at: 'w:empty', name: 'powerdown', gain: 0.6 }, { at: 'w:empty+0.3', name: 'cricket', gain: 0.4 }],
    act(s, c) {
      const gifts = [[0.3, 73], [0.95, 99]], v = total(c.t, 39828, gifts), a = c.t >= c.w('a') - 0.2;
      poppy(s, c, { ex: { eyes: 'wide', brows: 'raised', mouth: a ? 'flat' : 'grin' } }); tag(s, 'girl', v, { big: 1.15, pop: lastGift(c.t, gifts) }); board(s, ['MAYOR', 40000], ['POPPY', v]);
      if (!a) { runner(s, c, 'pickle', 0.3); runner(s, c, 'dad', 0.95); }
      else crowd(s, c, CP, { look: PC, ly: 1.3, mood: 'nervous', ex: (n, j) => ({ eyes: j % 2 ? 'sad' : 'wide', brows: 'worried' }), re: c.t >= c.w('and') - 0.15 ? [c.w('empty'), 'shrug', { stay: true }] : null });
      const m = mayorOn(s, c, MS, a ? 20 : 60); if (a) { life.react(m, c.t, c.w('tie'), 'laugh', { stay: true }); m.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); } else m.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true }); tag(s, 'mayor', 40000);
    } },
  // 19 ─ except Max.  Max had ONE word left.
  { id: 'max', line: 'L19', at: [1.2, -15.6], pad: [0.08, 0.25], cutAt: [1.55],
    shots: [{ pos: [2.6, 2.3, -16.9], look: [0.2, 0.7, -14.6], fov: 60 }, { pos: [1.75, 0.85, -16.05], look: [0.75, 0.95, -15.35], fov: 44 }],
    sfx: [{ at: 'w:except', name: 'plink', note: 2, gain: 0.6 }, { at: 'w:one', name: 'ding', gain: 0.7 }, { at: 'w:one+0.05', name: 'sparkle', gain: 0.5 }, { at: 0.5, name: 'step', gain: 0.4 }, { at: 0.85, name: 'step', gain: 0.4 }, { at: 1.2, name: 'step', gain: 0.4 }],
    act(s, c) {
      crowd(s, c, CP, { look: PC, ly: 1.3, mood: 'nervous', ex: { eyes: 'sad', brows: 'worried' }, each: (ch) => { const k = s.kid.group.position; if (c.t > 0.8) life.lookAt(ch, [k.x, 0.8, k.z], 0.9 * smooth(seg(c.t, 0.8, 1.3))); } });
      const P = [[-1.2, -13.4], [0.7, -15.3]], there = go(s, c, 'kid', P, -0.9, 1.25, { f: 105 }); s.kid.expr({ eyes: 'open', brows: 'angry', mouth: 'flat' });
      if (there) s.kid.pose({ armL: [0, 20, 0], armR: [0, 20, 0], torso: [-6, 0, 0], head: [8, 0, 0] });
      tag(s, 'kid', 1, { big: c.t > 1.55 ? 0.9 : 1.6, pop: c.t - c.w('one') });
    } },
  // 20 ─ forty thousand and ONE
  { id: 'one', line: 'L20', at: PC, pad: [0.08, 1.0], cutAt: ['w:and-0.1', 'w:one+0.55'],
    shots: [hornTwo, { pos: [2.75, 1.5, -13.9], look: [2.9, 1.75, -16.4], fov: 46 }, boardCU],
    sfx: [{ at: 1.35, name: 'plink', note: 4, gain: 0.5 }, { at: 'w:one', name: 'ding', gain: 0.9 }, { at: 'w:one+0.05', name: 'sparkle', gain: 0.8 }, { at: 'w:one+0.6', name: 'click', gain: 0.9 }, { at: 'w:one+0.62', name: 'thud', gain: 0.7 }, { at: 'w:one+0.7', name: 'jingle', gain: 0.6 }],
    act(s, c) {
      const one = c.w('one'), got = c.t >= one, flip = c.t >= one + 0.6;
      poppy(s, c, { ex: got ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'wide', brows: 'raised', mouth: 'flat' } }); tag(s, 'girl', got ? 40001 : 40000, { big: 1.2, pop: c.t - one });
      const k = put(s, 'kid', SP[0] + 0.12, SP[1], 90); life.idle(k, c.T, {}); const w = smooth(seg(c.t, one - 0.9, one - 0.5)) * (1 - smooth(seg(c.t, one + 0.1, one + 0.4)));
      k.pose({ head: [18 * w, 0, 0], torso: [-4 * w, 0, 0], armR: [70 * w, 20, 0] }).expr(got ? { eyes: 'happy', brows: 'raised' } : w > 0.4 ? { eyes: 'half', brows: 'raised', mouth: 'whisper' } : { eyes: 'open', brows: 'angry', mouth: 'flat' }); tag(s, 'kid', got ? 0 : 1, { pop: c.t - one });
      board(s, flip ? ['POPPY', 40001, 'win'] : ['MAYOR', 40000], flip ? ['MAYOR', 40000] : ['POPPY', got ? 40001 : 40000]);
      mayorOn(s, c, MS, 20).expr({ eyes: got ? 'shock' : 'half', brows: got ? 'worried' : 'raised', mouth: got ? 'o' : 'smirk' }); tag(s, 'mayor', 40000);
    } },
  // 21 ─ the mayor: "But I MADE that rule!"  (five more gone)
  { id: 'rule2', line: 'L21', at: MS, music: 'win', pad: [0.08, 0.7], cuts: 1, focus: 'mayor',
    shots: [{ pos: [2.2, 1.35, -15.7], look: [1.3, 1.45, -17.4], fov: 46 }],
    sfx: [{ at: 'w:rule+0.45', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const [v, since] = steps(c.t, 40000, c.words.map(w => w.start)), end = c.t - c.w('rule') - 0.4, lk = smooth(sat(end / 0.25));
      const m = mayorOn(s, c, MS, 40); megaphone(s, m, 0.1); m.pose({ armL: [0, 100 * (1 - lk), 0], head: [30 * lk, 0, 0], torso: [-6, 0, 0] }).expr(lk > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } : { eyes: 'angry', brows: 'angry', mouth: 'teeth' });
      tag(s, 'mayor', v, { big: 1.2, pop: since });
    } },
  // 22 ─ and Poppy said her first words in a year  (the music stops)
  { id: 'said', line: 'L22', at: PC, music: 'stop', pad: [0.1, 0.3], cutAt: ['w:first-0.1'],
    shots: [cpRev, { pos: [2.6, 1.2, -14.7], look: [2.9, 1.2, -16.2], fov: 40 }],
    sfx: [{ at: 'w:first', name: 'shimmer', gain: 0.4 }, { at: 'w:year+0.2', name: 'whoosh', gain: 0.4 }],
    act(s, c) {
      const br = smooth(seg(c.t, c.w('first'), c.dur));
      poppy(s, c, { horn: false, pose: { torso: [-8 * br, 0, 0], head: [6 * br, 0, 0], armL: [0, 20 * br, 0], armR: [0, 20 * br, 0] }, ex: { eyes: 'open', brows: 'angry', mouth: 'flat' } }); tag(s, 'girl', 40001, { big: 1.15 });
      crowd(s, c, CP, { look: PC, ly: 1.3, ex: { eyes: 'wide', brows: 'raised' }, each: ch => ch.pose({ torso: [8, 0, 0] }) }); stand(s, c, 'kid', [SP[0] - 0.3, SP[1] + 0.9], PC, { ex: { eyes: 'wide', brows: 'raised', mouth: 'o' } });
    } },
  // 23 ─ Poppy: "GIVE.  THEM.  BACK."
  { id: 'give', line: 'L23', at: PC, pad: [0.06, 0.25], cutAt: ['w:them-0.08', 'w:back-0.08'], focus: 'girl',
    shots: [{ pos: [2.5, 1.25, -14.3], look: [2.9, 1.25, -16.2], fov: 42, shake: 0.3 }, { pos: [2.75, 1.22, -15.0], look: [2.9, 1.22, -16.2], fov: 40, shake: 0.5 }, { pos: [3.0, 1.2, -15.45], look: [2.9, 1.2, -16.2], fov: 44, shake: 0.9 }],
    sfx: [{ at: 'w:give', name: 'boom', gain: 0.6 }, { at: 'w:them', name: 'boom', gain: 0.75 }, { at: 'w:back', name: 'boom', gain: 1 }, { at: 'w:back+0.05', name: 'crash', gain: 0.5 }, { at: 'w:back+0.3', name: 'rumble', gain: 0.6 }],
    act(s, c) {
      const [v, since] = steps(c.t, 40001, c.words.map(w => w.start));
      const g = poppy(s, c, { horn: false, ex: { eyes: 'angry', brows: 'angry', mouth: 'scream' } }); g.pose({ armR: [96, -12, 0], armL: [0, 30, 0], torso: [10, 0, 0], head: [-4, 0, 0] });
      tag(s, 'girl', v, { big: 1.1, pop: since, up: 0.02 });
    } },
  // 24 ─ and they came back: his counter drains, theirs fill up, every zip opens
  { id: 'back', dur: 3.1, at: [1.4, -16.4], music: 'win', cutAt: [1.25],
    shots: [{ pos: [1.75, 1.35, -15.6], look: [1.3, 1.5, -17.4], fov: 46 }, { pos: [2.7, 2.6, -17.2], look: [-0.1, 0.9, -15.0], fov: 62 }],
    sfx: [{ at: 0.1, name: 'powerdown', gain: 0.8 }, { at: 1.05, name: 'slide', gain: 0.7 }, { at: 1.2, name: 'click', gain: 0.9 }, { at: 1.3, name: 'jingle', gain: 0.7 }, { at: 1.35, name: 'sparkle', gain: 0.8 }]
      .concat([0, 1, 2, 3, 4, 5, 6, 7, 8].map(j => ({ at: 1.4 + j * 0.12, name: 'pop', gain: 0.55 })), [{ at: 2.0, name: 'kaching', gain: 0.5 }]),
    act(s, c) {
      const dr = Math.pow(sat((c.t - 0.1) / 0.95), 0.7), mv = Math.round(39995 * (1 - dr));
      const m = mayorOn(s, c, MS, 15); m.pose({ head: [30, 0, 0], armL: [20, 40, 0], armR: [20, 40, 0], torso: [-8, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true }); tag(s, 'mayor', mv, { big: 1.2, pop: mv <= 0 ? c.t - 1.05 : 0.02 });
      poppy(s, c, { horn: false, ex: { eyes: 'happy', brows: 'raised', mouth: 'grin' } }); board(s, ['POPPY', 39998, 'win'], ['MAYOR', mv]);
      crowd(s, c, CP, { look: PC, ly: 1.3, mood: 'happy', each: (ch, n, j, h) => { const t0 = 1.35 + 0.9 * h, on = c.t >= t0; tag(s, n, on ? 100 : 0, { pop: c.t - t0 }); if (on) { life.react(ch, c.t, t0, 'cheer', { stay: true }); ch.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', open: 0.5 }); } else ch.expr({ eyes: 'wide', brows: 'raised' }); } });
      const k = stand(s, c, 'kid', [SP[0] - 0.3, SP[1] + 0.9], PC, {}); tag(s, 'kid', c.t > 1.4 ? 100 : 0, { pop: c.t - 1.4 }); if (c.t > 1.4) { life.react(k, c.t, 1.4, 'cheer', { stay: true }); k.expr({ eyes: 'happy', mouth: 'grin' }); }
    } },
  // 25 ─ now everybody talks as much as they like
  { id: 'now', line: 'L24', at: [0, -7], pad: [0.08, 0.2], cutAt: ['w:as-0.1'],
    shots: [{ pos: [0.2, 2.3, -2.4], look: [0, 0.95, -6.8], fov: 60 }, { pos: [2.35, 0.95, -4.2], look: [2.35, 0.78, -6.45], fov: 46 }],
    sfx: [{ at: 0.1, name: 'jingle', gain: 0.5 }, { at: 0.6, name: 'pop', gain: 0.4 }, { at: 1.4, name: 'pop', gain: 0.4 }],
    act(s, c) { chatter(s, c); } },
  // 26 ─ which is lovely.  Mostly.  Though some people miss the days when ...   (Grandma never stops; the last shot is the first shot)
  { id: 'miss', line: 'L25', at: [0, -6.4], pad: [0.05, 0.0], also: [{ line: 'L26', at: 0.9, bg: true }], cutAt: ['w:though-0.12', 'w:miss-0.05'],
    shots: [{ pos: [0, 1.0, -3.6], look: [0, 0.92, -6.4], fov: 54 }, { pos: [0.3, 0.82, -5.0], look: [0.05, 0.76, -6.3], fov: 42 }, hookCam],
    sfx: [{ at: 'w:mostly', name: 'wah', gain: 0.35 }],
    act(s, c) {
      if (c.t >= c.w('miss') - 0.05) {       // back where we started: the jogger and the baker, talking
        const j = put(s, 'jogger', JH[0], JH[1], -52), b = put(s, 'baker', BH[0], BH[1], 52); life.idle(j, c.T, { mood: 'happy' }); life.idle(b, c.T, {}); life.lookAt(j, [BH[0], 1.3, BH[1]], 1); life.lookAt(b, [JH[0], 1.35, JH[1]], 1); b.expr({ eyes: 'open', brows: 'raised', mouth: 'smile' }); life.talkGesture(j, c.T * 1.3, 0.9, 'both'); j.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', open: 0.25 + 0.4 * Math.abs(sin(c.T * 10)) });
        put(s, 'florist', 0, 0); life.stroll(s.florist, c.T + 4, [[-17, -4.55], [-7, -4.55]], { speed: 1.1 }); stand(s, c, 'teen', [-14.4, -3.8], [-12, -3], { ex: { eyes: 'half', mouth: 'flat' }, mood: 'bored' });
        return;
      }
      const tired = smooth(seg(c.t, c.w('mostly') - 0.2, c.w('mostly') + 0.3));
      const g = put(s, 'grandma', -0.62, -6.4, 50); life.idle(g, c.T, { mood: 'happy' }); life.lookAt(g, [0, 0.8, -6.3], 1); life.talkGesture(g, c.T * 1.2, 0.9, 'both'); g.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const k = put(s, 'kid', 0, -6.3, 0); life.idle(k, c.T, {}); k.pose({ head: [-10 * tired, -14 * tired, 0], torso: [6 * tired, 0, 0] }).expr(tired > 0.5 ? { eyes: 'half', brows: 'worried', mouth: 'flat' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const p = put(s, 'girl', 0.58, -6.4, -35); life.idle(p, c.T, {}); life.lookAt(p, [0, 0.8, -6.3], 0.8); p.expr(tired > 0.5 ? { eyes: 'half', brows: 'skeptic', mouth: 'flat' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
      if (tired > 0.5) life.react(k, c.t, c.w('mostly') + 0.5, 'facepalm', { stay: true });
    } },
];

// Grandma talking at the postie (beats 2 and 3).  v = her counter, out = seconds since she ran out (< 0: still going)
function granTalk(s, c, v, out) {
  const g = put(s, 'grandma', GR[0], GR[1], 48), p = put(s, 'postie', PT[0], PT[1], -50), done = out > 0;
  life.idle(g, c.T, { mood: 'happy' }); life.lookAt(g, [PT[0], 1.35, PT[1]], 1); life.talkGesture(g, c.T * 1.4, 0.95, 'both');
  g.expr(done ? { eyes: out < 1 ? 'shock' : 'angry', brows: out < 1 ? 'raised' : 'angry' } : { eyes: 'happy', brows: 'raised', mouth: 'smile', open: 0.2 + 0.4 * Math.abs(sin(c.T * 11)) });
  life.idle(p, c.T, { mood: 'bored' }); life.lookAt(p, [GR[0], 1.2, GR[1]], 1); p.expr({ eyes: done ? 'happy' : 'half', brows: done ? 'raised' : 'worried', mouth: done ? 'smile' : 'flat' });
  if (!done) life.react(p, c.T % 2.2, 0.2, 'nod', {}); else life.react(p, out, 0.25, 'wave', { hold: 0.5 });
  tag(s, 'grandma', v, { pop: done ? out : 0.03 }); tag(s, 'postie', 93);
}
// the whole town, talking  (pairs by the fountain; Poppy talks Max's ear off)
function chatter(s, c) {
  const pairs = [['grandma', 'postie', [-2.6, -6.6], [-1.85, -6.4]], ['baker', 'jogger', [-1.5, -8.0], [-0.75, -7.9]], ['officer', 'builder', [0.4, -7.4], [1.15, -7.5]], ['mum', 'dad', [-3.4, -8.4], [-2.65, -8.6]], ['florist', 'boss', [1.0, -5.7], [0.3, -5.6]],
    ['grandpa', 'pickle', [3.3, -8.3], [4.05, -8.1]], ['teen', 'artist', [-0.6, -5.9], [-1.3, -5.6]], ['fishmonger', 'kid_afro', [-4.3, -6.3], [-3.6, -6.0]], ['girl', 'kid', [2.0, -6.4], [2.7, -6.5]]];
  for (const [a, b, pa, pb] of pairs) { put(s, a, pa[0], pa[1]); put(s, b, pb[0], pb[1]); life.chat(s[a], s[b], c.T + pa[0], { turn: 1.1 }); for (const n of [a, b]) s[n].expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' }); }
  life.talkGesture(s.girl, c.T * 1.4, 1, 'both'); s.girl.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', open: 0.3 + 0.4 * Math.abs(sin(c.T * 12)) });
  s.kid.expr({ eyes: 'half', brows: 'worried', mouth: 'smile' });
}

for (const b of B) AT[b.id] = b.at;
export const beats = B.map(b => ({ ...b, act(s, c) { b.act(s, c); settle(s); } }));
