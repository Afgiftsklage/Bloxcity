// INSPECTOR SQUINT, lift test v3 (22 Dec 2026): the key gag of pilot 1, "WHO Walked on Mom's CLEAN Floor?" (script lines L07 to L10), muted, 10 s.
// Squint runs from his own footprints; Wren picks him up and the prints stop; she stamps him down once: one clean pair; she lifts him again and looks from the prints to his soles.
// First time the new Squint and Wren share a frame, in one kitchen, under one clay (engine/clay.js v3).
// THE FILM IS FRAMES 45-344 of the timeline (1.5 s of run-up first).  All times below are FILM seconds; T() turns them into timeline seconds.
//   node tools/squint-stills.mjs out 45,117,118,219,344 --ep squint_lift
import * as THREE from 'three';
import * as cam from '../../web/src/engine/cam.js';
import { applyFraming } from '../../web/src/engine/camera.js';
import { clayHouse, clayify } from '../../web/src/engine/clay.js';
import { SQUINT2, Squint2, ShinyFloor, jamMaterial3, jamPrint, clay2 } from '../../web/src/squint2.js';
import { FAMILY, FACES, FACES2, sculpt, drape } from '../../web/src/squint-family.js';
import { key, lower, aim, eyesTo, under } from '../../web/src/squint-carry.js';
import { GAIT } from '../../web/src/engine/tracks.js';
import { QUALITY } from '../../web/src/quality.js';
import { wobble, rad } from '../../web/src/engine/util.js';

const Q = new URLSearchParams(globalThis.location?.search ?? ''); export const LIFT = globalThis.LIFT ??= {};
export const PRE = 1.5; const T = x => x + PRE;
const SS = +(Q.get('ss') ?? 1); if (SS !== 1) { QUALITY.width = Math.round(QUALITY.width * SS); QUALITY.height = Math.round(QUALITY.height * SS); }          // ?ss=1.5: drawn larger, scaled down by tools/squint2-finish.py down
QUALITY.look2.shadow.taps = 26; Object.assign(QUALITY.look2.night.rim2, { color: '#ffd9a0', intensity: 1.1 });                                                  // only evidence is red: look 2's orange edge light turned skin red on the shadow side (this page only)
clayHouse({ v3: true });
GAIT.scamper = { name: 'run', speed: 0.62, amp: 44, step: 0.33 };
export const characters = { squint: SQUINT2, wren: FAMILY[Q.get('wren')] ?? FAMILY.wren, ...(Q.has('mom') && { mom: FAMILY.mom2 }) };          // ?wren=wren2b: the second Wren in the same film; without it everything is as delivered
const W2 = FAMILY[Q.get('wren')]?.look;
export const props = [{ name: 'sq', file: 'lib/prop_squint2.glb' }, { name: 'dress', file: 'lib/prop_squint_dressing.glb' }];
export const set = { model: 'lib/set_squint_kitchen.glb', noCast: /^(Wall_|Skirting|KitchenWin_|WinFrame|HallLampShade|Hall(Back|Side)|Floor)/, bounds: { x: [-2.4, 2.4], y: [0.05, 2.6], z: [-2.0, 4.2] } };
export const acting = { life: 0.75, gaze: 0, spring: 1 };

// ---- staging (metres).  Door left, table middle, stools right.  He comes round the right-hand end of the table from the toast by the stool and curls in front of it.
const K = 0.46, PIT = (0.30 + 0.185) * K, TOAST = [0.53, -0.90], W = [0.165, -0.243], STEP = [-0.035, -0.23], FACE = -62;
const dirOf = a => [Math.sin(rad(a)), Math.cos(rad(a))], at = (a, d, y, k = 1) => { const f = dirOf(a); return [W[0] + STEP[0] * k + f[0] * d, y, W[1] + STEP[1] * k + f[1] * d]; };          // k = 1: after her one step back onto a clean tile
const S = at(-74, 0.385, PIT), H1 = at(-62, 0.335, 0.765, 0), H1b = at(-62, 0.325, 0.76), UPP = at(-62, 0.31, 0.83), H2 = at(-60, 0.33, 0.73), H3 = at(-62, 0.365, 0.775);
export const M = { grab: 2.30, off: 2.43, high: 2.98, wind: 5.42, stamp: 5.87, free: 6.17, up: 6.62, cut: 7.60 };
const RUN = [[0.60, -0.60], [0.50, -0.26], [0.24, -0.03], [-0.15, -0.04]], RUNEND = [-0.50, -0.02];
export const scene = {
  tracks: {
    squint: [{ t: 0, at: TOAST, face: 0, pose: { torso: [4, 0, 0], armL: [10, 26, 0], armR: [10, 26, 0], elbowL: 74, elbowR: 74 }, look: null, swing: 0.55, gait: 'scamper' }, { t: T(3.0), at: RUNEND, via: RUN, gait: 'scamper', leave: T(-1.05) }],
    wren: [{ t: 0, at: [1.12, -0.50], face: -78, pose: {}, look: null }, { t: T(2.02), at: W, leave: T(1.02), speed: 1.1, face: FACE, swing: 0.5 }],
  },
  camera: [
    cam.seg('room', 0, T(M.cut), cam.take(cam.F([0.27, 0.86, 2.55], [0.25, 0.27, -0.55], { fov: 32, focus: 'squint' }), [{ move: 'push', to: cam.F([0.05, 1.02, 3.25], [0.02, 0.455, -0.20], { fov: 31, focus: [0, 0.8, -0.1] }), at: T(0.75), dur: 2.0, ease: 'io5' }]), { subject: 'squint' }),
    cam.seg('close', T(M.cut), T(10), cam.take(cam.F([-0.68, 1.54, 2.34], [0.01, 0.455, -0.34], { fov: 33.5, focus: [0, 0.9, -0.35] }), [{ move: 'push', to: cam.F([-0.66, 1.52, 2.28], [0.01, 0.465, -0.34], { fov: 33.5, focus: [0, 0.9, -0.35] }), at: T(M.cut), dur: 3.2, ease: 'lin' }]), { subject: 'wren' }),
  ],
};

export function setup(s) {
  { const C = s.THREE.ShaderChunk; C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('i < 8; i++', 'i < 16; i++').replace('(float(i) + 0.5) / 8.0', '(float(i) + 0.5) / 16.0'); }
  const o = n => s.lib.sq.getObjectByName(n) ?? s.lib.dress.getObjectByName(n), put = (n, x, z, ry = 0, y = 0, sc = 1) => { const m = o(n); m.position.set(x, y, z); m.rotation.y = rad(ry); m.scale.setScalar(sc); return m; };
  // Wren: skin away from yellow, lids thinner; then the usual rig
  if (!W2) s.wren.group.traverse(m => { if (m.isMesh && m.material.name === 'clay_skin') m.material.color.set('#C3A88B'); if (m.isMesh && m.material.name === 'clay_wool') m.material.color.set('#5F6A4B'); });
  s.wren.group.traverse(m => { if (m.isMesh && /^Tee/.test(m.name)) { const P = m.geometry.attributes.position; m.geometry.computeBoundingBox(); const top = m.geometry.boundingBox.max.y; for (let i = 0; i < P.count; i++) { const k = 1 - 0.30 * sm(0.045, 0.10, top - P.getY(i)) * Math.max(sm(0.030, 0.060, Math.abs(P.getX(i))), sm(0.02, -0.02, P.getZ(i))); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } P.needsUpdate = true; } });          // the shirt stays inside the cardigan when she reaches
  const CL = { tile: 0.24, dents: 0.0050, prints: 0.00055, colour: 0.15 }, inRig = k => ({ ...CL, tile: CL.tile / k, dents: CL.dents / k, prints: CL.prints / k });
  if (W2) { const k = 0.40 / 1.40; sculpt(s.wren, { look: W2, clay: { tile: k, dents: 0.0068 / 1.40, prints: 0.00010 / 1.40, colour: 0.13 } }); s.wren.group.traverse(m => { if (m.isMesh && m.material.name === 'clay_trousers') s.look2fx.seen.add(m.material); });          // without this the look's blue edge light paints a hard patch on a bent thigh
    if (s.mom) { sculpt(s.mom, { look: 'mom2', clay: { tile: 0.40 / 1.62, dents: 0.0062 / 1.62, prints: 0.00010 / 1.62, colour: 0.13 } }); s.mom.group.visible = false; } } else { s.wren.mouthDrop = 0.0535; sculpt(s.wren, { clay: inRig(1.40) }); } s.sq = new Squint2(s, { lips: true, jaw: !!globalThis.SQ_JAW }); s.sq.uMilk.value.set(0.66, 0.08, 0.186);
  // table a little to the left so that he can run round its end; stools and bucket on the right
  for (const [n, m] of s.props) if (/^Table/.test(n) && m.parent === s.room) { m.position.x -= 0.24; s.rest.get(m).p.x -= 0.24; }
  put('Toast', TOAST[0] + 0.01, TOAST[1] + 0.03, 30, 0, 1.35); o('Crumb').visible = false; put('Stool', 0.90, -0.98, 12); put('Stool2', 1.18, -0.55, 40); put('PopBowl', 0.90, -0.98, 0, 0.503); put('Bucket', 0.80, -1.50, 0, 0, 1.0); const mop = put('Mop', 0.98, -1.52, 0); mop.rotation.set(rad(-7), 0, rad(-9));
  put('Pendant', -0.16, -1.18, 0, 1.52, 1.0); put('JamJar', 0.20, -1.02, -20, 0.66, 1.25); put('Knife', 0.05, -0.98, 28, 0.66, 1.15); put('Loaf', -0.22, -1.24, -12, 0.66, 1.0); put('LemonBowl', -0.50, -1.12, 0, 0.66, 1.0); put('CounterLamp', 0.80, -1.86, 0, 0.838, 1.05); put('Towel', -0.13, -1.498, 0, 0.77, 1.0); put('Boots', -1.52, -1.86, 25); put('Mat', -0.98, -1.52, 0, 0, 1.25);
  { let i = 0; for (const [n, m] of s.props) if (/^Cab(Door|Panel|Knob)/.test(n)) { const k = +n.at(-1), a = [0.7, -0.9, 0.4, 1.1, -0.6, 0.8][k] ?? 0; m.rotation.z += rad(a) * (/Knob/.test(n) ? 0 : 1); s.rest.get(m).q.copy(m.quaternion); i++; } }
  for (const r of [s.lib.sq, s.lib.dress, s.room]) clayify(r, { all: CL });
  const jam = s.jam = jamMaterial3(); s.look2fx.seen.add(jam); for (const r of [s.lib.sq, s.lib.dress, s.squint.group]) r.traverse(m => { if (m.isMesh && m.material.name === 'jam') m.material = jam; });
  for (const n of ['LeftSole', 'RightSole']) { const m = s.squint.group.getObjectByName(n); m.scale.set(0.90, 0.55, 0.93); s.squint.rest.get(m).s.copy(m.scale); }
  { const g = o('JarGlass').material; Object.assign(g, { transparent: true, opacity: 0.30, depthWrite: false, roughness: 0.12 }); g.opacity = 0.08; g.color.set('#8fa39c'); o('JarGlass').castShadow = false; }
  for (const n of ['LampBulb', 'LampShade', 'LampInner', 'LampTrim', 'LampCord', 'CLampShade']) o(n).castShadow = false;
  o('LampInner').material.emissiveIntensity = 1.5; o('CLampShade').material.emissiveIntensity = 1.05; s.obj('HallLampShade').material.emissiveIntensity = 1.15;
  const sky = s.mats.nightsky; sky.emissive.set('#fff'); sky.emissiveMap = duskSky(); sky.emissiveIntensity = 0.85; sky.needsUpdate = true;
  { const w = s.obj('KitchenWin_Sky'), P = w.geometry.attributes.position, uv = w.geometry.attributes.uv; w.geometry.computeBoundingBox(); const b = w.geometry.boundingBox; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - b.min.x) / (b.max.x - b.min.x), (P.getY(i) - b.min.y) / (b.max.y - b.min.y)); }
  o('PrintL').visible = o('PrintR').visible = false; s.prints = null;
  s.printArt = { L: [1, 2, 3].map(i => jamPrint(1, i, { size: 0.165, sc: 0.50 })), R: [4, 5, 6].map(i => jamPrint(-1, i, { size: 0.165, sc: 0.50 })), pair: [jamPrint(1, 11, { clean: true, size: 0.172, sc: 0.53 }), jamPrint(-1, 12, { clean: true, size: 0.172, sc: 0.53 })] };
  for (const m of [...s.printArt.L, ...s.printArt.R, ...s.printArt.pair]) s.look2fx.seen.add(m.material);
  // lights: warm key from the left front, the pendant over the table and the counter lamp (both in the picture), dusk through the window, the hall lamp
  const add = (l, p, t) => { l.position.set(...p); s.scene.add(l); if (l.target && t) { l.target.position.set(...t); s.scene.add(l.target); } return l; };
  s.pend = add(new THREE.SpotLight('#ffcb84', 1, 0, 1.05, 0.7, 2), [-0.16, 1.57, -1.18], [-0.10, 0, -0.95]); s.pend.castShadow = true; s.pend.shadow.mapSize.set(1024, 1024); s.pend.shadow.bias = -0.0012; s.pend.shadow.normalBias = 0.003; s.pend.shadow.camera.near = 0.5; s.pend.shadow.camera.far = 9; s.pend.shadow.radius = -0.03;
  s.cl = add(new THREE.PointLight('#ffc67a', 1, 2.2, 2), [0.80, 1.16, -1.78]); s.hallL = add(new THREE.PointLight('#ffca86', 1, 3.0, 2), [-0.92, 0.72, -3.15]); s.fillL = add(new THREE.PointLight('#8fc3cf', 1, 5, 2), [1.7, 1.1, 1.6]);
  s.key.shadow.mapSize.set(2048, 2048); s.key.shadow.radius = -0.020; s.floor = new ShinyFloor(s, s.obj('Floor')); s.look2 = { hero: 0.75, behind: 1.0 };
  s.gtao.updateGtaoMaterial({ radius: 0.16, thickness: 0.35, scale: 1.15, samples: 20 }); s.gtao.updatePdMaterial({ radius: 11, samples: 16, rings: 2 }); s.gtao.blendIntensity = 0.9;
}
export function base(s, c) {
  s.now = c.T - PRE;
  s.renderer.toneMappingExposure = 1.0; s.scene.environmentIntensity = 0.10; s.practical.intensity = 0; s.ceiling.intensity = 0; s.scene.background.set('#0d1a24');
  s.hemi.intensity = 0.12; s.hemi.color.set('#6a9dbd'); s.hemi.groundColor.set('#3a3830');
  s.key.color.set('#fff0dc'); s.key.intensity = 58; s.key.angle = 0.36; s.key.penumbra = 1; s.key.position.set(-1.95, 2.45, 1.95); s.key.target.position.set(0.08, 0.50, -0.20);
  s.rim.color.set('#6fb2d6'); s.rim.intensity = 0.6; s.pend.intensity = 9; s.cl.intensity = 0.55; s.hallL.intensity = 0.10; s.fillL.intensity = 0.8;
}
export const beats = [{ id: 'floor', shots: [{ pos: [0, 0.5, 2], look: [0, 0.3, 0] }] }];

// ==================================================================== the performance (film seconds)
const V = THREE.Vector3, E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ')), sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function afterActing(s, TT) {
  const t = s.now = TT - PRE, q = s.squint, w = s.wren;
  const c = key(t, [[1.62, [0, 0, 0, 0, 0, 0]], [2.26, [0.215, 0.030, 0, 50, 0, 0]], [M.off, [0.220, 0.030, 0, 52, 0, 0]], [M.high, [0.008, 0.030, 0.010, -7, 4, 2], { settle: 0.14 }], [5.10, [0.006, 0.026, 0.012, -5, 2, 2]], [M.wind + 0.12, [0.012, 0.030, 0.008, -10, 2, 1]], [M.stamp, [0.250, 0.035, 0, 43, 0, 0], { ease: 'in' }], [M.free, [0.245, 0.035, 0, 42, 0, 0]], [M.up + 0.05, [0.010, 0.030, 0.010, -5, 2, 1], { settle: 0.12 }], [7.35, [0.004, 0.022, 0.014, -4, 2, 3]], [10.5, [0.004, 0.022, 0.014, -4, 2, 3]]]);
  lower(w, { drop: c[0], back: c[1], side: c[2], lean: c[3], twist: c[4], tilt: c[5], steps: { body: STEP.map(v => v * key(t, [[4.70, 0], [5.28, 1]])), R: foot(t, 4.70), L: foot(t, 4.96) } });
  drape(w);
  // ---- Squint.  On the floor the engine runs him; from the frame his feet leave it, he goes where her hands go
  const bodyYaw = new THREE.Euler().setFromQuaternion(q.group.quaternion, 'YXZ').y * 180 / Math.PI;
  if (t >= M.off) {
    const P = s.takeoff ?? [-0.15, PIT, -0.045, -80];
    const legs = key(t, [[M.off, 1], [3.45, 1], [4.55, 0], [5.0, 0]]), flat = key(t, [[5.35, 0], [M.stamp - 0.07, 1], [M.free, 1], [M.free + 0.30, 0]]);
    const g = key(t, [[M.off, P.slice(0, 3)], [M.high, H1, { settle: 0.16 }], [4.72, H1], [5.25, H1b], [M.wind + 0.12, UPP], [M.stamp, S, { ease: 'in' }], [M.free, S], [M.up, H2, { settle: 0.12 }], [M.up + 0.10, H2], [7.30, H3, { settle: 0.10 }], [10.5, H3]]);
    const yaw = key(t, [[M.off, P[3]], [M.high + 0.1, -30], [5.3, -28], [M.stamp - 0.05, -14], [M.free, -14], [M.up + 0.1, -26], [7.4, -30]]);
    const ph = (t - M.off) * 2 * Math.PI * 2.7 + (s.phase0 ?? 0), jig = legs * 0.0035 * Math.sin(ph * 2), squash = 1 - 0.075 * key(t, [[M.stamp - 0.01, 0], [M.stamp + 0.05, 1], [M.stamp + 0.22, 0.12], [M.free + 0.08, -0.35], [M.free + 0.4, 0]]);
    q.group.position.set(g[0], Math.max(0, g[1] - PIT + jig), g[2]); q.group.quaternion.copy(E(0, yaw, 0)); q.group.scale.set(K * (1 + (1 - squash) * 0.5), K * squash, K * (1 + (1 - squash) * 0.5));
    const k = sm(M.off, M.off + 0.16, t), T0 = q.rest.get(q.torso), swing = key(t, [[M.off, 0], [M.high - 0.1, 1], [M.high + 0.35, -0.5], [M.high + 0.75, 0.2], [M.high + 1.2, 0], [M.free, 0], [M.free + 0.3, 0.8], [M.free + 0.65, -0.4], [M.free + 1.0, 0]]);
    q.torso.position.lerp(T0.p, k); q.torso.quaternion.slerp(E(4 * (1 - flat) + swing * 3, 0, -swing * 2.5).multiply(new THREE.Quaternion().slerp(q.torso.quaternion, 0.15)), k);
    for (const [S1, m] of [['L', 1], ['R', -1]]) {
      const a = ph + (m > 0 ? 0 : Math.PI), run = [20 + 50 * Math.sin(a), 42 - 38 * Math.cos(a - 0.3), 22 * Math.cos(a)], drift = Math.sin(t * 1.9 + m) * 4 + swing * 12, hang = [30 + m * 5 + drift, 14 + m * 6 - drift * 0.4, -44], flop = [0, 0, 0];
      const v = run.map((x, i) => mix(mix(hang[i], x, legs), flop[i], flat)); q['leg' + S1].quaternion.slerp(E(-v[0], 0, m * 3 * (1 - flat)), k); q['knee' + S1].quaternion.slerp(E(v[1], 0, 0), k); q['shoe' + S1].quaternion.slerp(E(v[2], m * 6 * (1 - flat), 0), k);
      const arm = key(t, [[M.off, [16, 52, 0, 70]], [M.high, [10, 60, 0, 62]], [4.2, [16, 50, 0, 76]], [M.wind, [16, 50, 0, 76]], [M.stamp, [2, 66, 0, 40]], [M.free + 0.3, [14, 54, 0, 70]], [8, [10, 48, 0, 82]]]);         // elbows out over her hands, almost dignified
      q['arm' + S1].quaternion.slerp(E(-arm[0], 0, m * arm[1]), k); q['elbow' + S1].quaternion.slerp(E(-arm[3], 0, 0), k); }
  }
  const lensYaw = key(t, [[-1.5, 22], [1.2, 14], [2.3, 4], [M.off + 0.10, 6], [M.high, -22], [3.6, -26], [4.0, -6], [4.55, -34], [5.2, -20], [M.stamp, -14], [6.4, -12], [7.1, -26], [8.1, -44], [9.0, -6], [9.7, -20]]);
  const lensUp = key(t, [[-1.5, -6], [2.3, -10], [M.high, 4], [3.6, -14], [4.0, -24], [5.0, -24], [M.wind + 0.1, 2], [M.stamp + 0.05, -26], [M.free + 0.1, -6], [6.75, -26], [7.7, -20], [8.6, 0], [9.6, 2]]), lensTilt = key(t, [[0, -8], [2.4, -6], [3.0, 7], [4.0, -7], [4.8, 6], [5.6, 0], [6.6, 0], [7.2, -8], [8.6, 5]]);
  const by = t >= M.off ? new THREE.Euler().setFromQuaternion(q.group.quaternion, 'YXZ').y * 180 / Math.PI : bodyYaw, hy = Math.max(-86, Math.min(86, ((lensYaw - by + 540) % 360) - 180));
  q.head.quaternion.copy(E(-lensUp - 6 * 0, hy, -lensTilt).multiply(new THREE.Quaternion().slerp(q.head.quaternion, 0.25))); q.group.updateWorldMatrix(true, true);
  // ---- Wren: she bends from hips and knees with both feet planted, takes the weight back over her heels, and never hurries her face
  const V3 = o => o.getWorldPosition(new V()).toArray(), lens = V3(q.group.getObjectByName('Lens')), soles = (() => { const a = V3(q.shoeL), b = V3(q.shoeR); return a.map((x, i) => (x + b[i]) / 2); })(), pr = [S[0], 0, S[2]], trail = [0.02, 0, -0.03], you = [-0.66, 1.45, 2.3];
  const look = (lag) => { const u = t + lag, P = { sq: lens, soles, pr, trail, you, ahead: [-0.4, 0.45, 0.2] }, ks = [[-2, 'ahead'], [1.2, 'sq'], [3.05, 'trail'], [3.95, 'sq'], [4.95, 'pr'], [6.55, 'sq'], [7.05, 'pr'], [8.15, 'soles'], [9.0, 'you']]; let v = P[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.30, u); if (k > 0) v = v.map((x, j) => mix(x, P[ks[i][1]][j], k)); } return v; };
  const cheat = key(t, [[2.0, 0.10], [2.9, 0.22], [5.3, 0.22], [M.stamp, 0.42], [M.free + 0.1, 0.42], [M.up + 0.2, 0.18], [7.2, 0.20], [10, 0.20]]);          // the head opens a little toward the lens, the eyes stay on the thing itself
  aim(w, look(-0.05).map((x, i) => mix(x, [-0.05, 0.75, 1.6][i], cheat)), { w: 0.78, yaw: 72, pitch: 38, tilt: key(t, [[0, 0], [3.0, 0], [3.6, 6], [5.0, 4], [6.0, 0], [8.0, 4], [9.2, 7]]) });
  const hold = key(t, [[1.70, 0], [M.grab, 1]]); s.miss = 0; if (t >= M.off) { const near = sm(0.02, 0.22, q.group.position.y); if (near > 0) { const m = under(w, q, 1); if (m > -0.006) { const d = [w.group.position.x - q.group.position.x, w.group.position.z - q.group.position.z], l = Math.hypot(...d), g = Math.min(0.10, (m + 0.006) * 1.15) * near; q.group.position.x += d[0] / l * g; q.group.position.z += d[1] / l * g; q.group.updateWorldMatrix(true, true); } } }          // he hangs exactly as far out as her arms are long
  s.miss = under(w, q, hold, { spread: 0.075 * (1 - sm(M.grab - 0.16, M.grab + 0.02, t)) });
  // ---- her face: deadpan, and one eyebrow
  const f = wrenFace(t), e = eyesTo(w, look(0.08)); f.look = [e[0], e[1]]; w.face.shape(f, Math.max(...[1.32, 3.12, 4.98, 7.0, 8.12, 9.0].map((b, i) => blinkAt(t - b, i === 5 ? 0.34 : 0.22)))); w.face.mesh.visible = false;
}
const foot = (t, a) => { const k = key(t, [[a, 0], [a + 0.30, 1]]); return [STEP[0] * k, STEP[1] * k, 0.045 * Math.sin(Math.PI * k)]; };
const F0 = { lid: [38, 38], low: 60, lidT: -3, browY: [0.02, 0.02], browT: [0, 0], mouth: { w: 0.36, c: -0.03, s: 0, x: 0 } };
function wrenFace(t) {
  const k = (...a) => key(t, a), up = k([3.6, 0], [3.9, 1], [4.8, 1], [5.1, 0], [8.95, 0], [9.2, 1]), set1 = k([5.0, 0], [5.4, 1], [6.1, 1], [6.5, 0]), flat = k([8.9, 0], [9.2, 1]);
  return { ...F0, lid: [mix(mix(38, 26, set1), 20, flat), mix(mix(38, 26, set1), 24, flat)], browY: [mix(0.02, 0.02, up) - 0.18 * set1, mix(0.02, 0.36, up) - 0.18 * set1], browT: [-0.10 * set1, 0.04 * up - 0.10 * set1], mouth: { w: mix(0.36, 0.40, flat), c: mix(-0.03, -0.06, set1) - 0.03 * flat, s: 0.05 * up, x: 0 } };
}
const blinkAt = (u, d = 0.24) => u > 0 && u < d ? Math.sin(Math.PI * u / d) : 0;
function squintFace(s, t) {
  const k = (...a) => key(t, a), swell = k([3.45, 1.12], [3.85, 1.50, { settle: 0.1 }], [4.05, 1.50], [4.45, 1.85, { settle: 0.06 }], [5.45, 1.85], [5.85, 1.25], [6.45, 1.25], [6.85, 1.85, { settle: 0.08 }], [7.7, 1.80], [8.5, 1.35], [10, 1.35]), g = sat((swell - 1.12) / 0.73);
  const look = k([-1.5, [0.62, -0.22]], [1.2, [0.70, -0.28]], [2.35, [0.62, -0.30]], [M.off + 0.12, [0.1, 0.45]], [3.1, [-0.2, 0.1]], [3.45, [0.3, -0.7]], [4.1, [0.55, -0.72]], [4.32, [0.55, -0.72]], [4.58, [-0.52, -0.74]], [4.90, [-0.52, -0.74]], [5.12, [0.35, -0.70]], [5.5, [0.2, -0.3]], [M.stamp + 0.05, [0, 0.35]], [6.4, [0, 0]], [6.62, [0.18, -0.80]], [7.5, [0.18, -0.80]], [7.9, [-0.55, -0.5]], [8.35, [-0.55, -0.5]], [8.75, [0.62, -0.25]], [9.25, [0.62, -0.25]], [9.6, [-0.2, 0.0]]);
  const scare = k([M.off - 0.02, 1], [3.3, 0.55], [3.9, 0.2], [5.4, 0.1], [M.stamp, 1], [6.5, 0.3], [6.8, 0.8], [7.6, 0.3], [8.6, 0]);
  s.sq.update({ swell, lid: mix(mix(22, 60, scare), 70, g), lidTilt: mix(-6, 0, g), low: mix(58, 76, g), pupil: mix(mix(1, 0.74, scare), 1.16, g), look, gaze: 0, ownBlinks: true, blink: Math.max(...[0.72, 3.2, 5.36, 6.36, 8.62].map(b => blinkAt(t - b, 0.2))),
    brow: { y: mix(mix(0.112, 0.140, scare), 0.190, g), tilt: mix(0.10, -0.16 * scare, 1 - g * 0.5), thick: 0.0175 }, mouth: { w: mix(mix(0.104, 0.118, scare), 0.084, g), open: k([-1.5, 0.018], [1.0, 0.024], [2.3, 0.020], [M.off + 0.1, 0.036], [3.2, 0.024], [3.8, 0.012], [4.4, 0.013], [5.4, 0.010], [M.stamp + 0.05, 0.034], [6.5, 0.012], [6.85, 0.022], [7.7, 0.015], [8.5, 0.013]), curve: mix(-0.42 * scare - 0.08, -0.1, g), tilt: 0.06 * Math.sin(t * 2.1) } });
}

// Every print is found from the soles themselves: pose the whole film once (no drawing) and note each frame where a shoe that was in the air is down again.
function findPrints(s) {
  const out = [], V3 = THREE.Vector3, st = { L: [], R: [] }; s.takeoff = null; const f0 = Math.round(T(M.off) * 30 - 0.5);
  { BT.pose(f0 - 1); const p = s.squint.group.position, y = new THREE.Euler().setFromQuaternion(s.squint.group.quaternion, 'YXZ').y; s.takeoff = [p.x, PIT, p.z, y * 180 / Math.PI]; const a = new THREE.Euler().setFromQuaternion(s.squint.legL.quaternion, 'YXZ').x, b = new THREE.Euler().setFromQuaternion(s.squint.legR.quaternion, 'YXZ').x; s.phase0 = a < b ? 0.6 : 0.6 + Math.PI; }
  const SM = { L: s.squint.group.getObjectByName('LeftSole'), R: s.squint.group.getObjectByName('RightSole') }, tv = new V3(), soleY = k => { const o = SM[k], P = o.geometry.attributes.position; let lo = 9; for (let i = 0; i < P.count; i += 3) lo = Math.min(lo, tv.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); return lo; };
  for (let f = 0; f < BT.frames; f++) { BT.pose(f); s.squint.group.updateWorldMatrix(true, true); for (const k of ['L', 'R']) { const o = k === 'L' ? s.squint.shoeL : s.squint.shoeR, p = o.getWorldPosition(new V3()), z = new V3(0, 0, 1).transformDirection(o.matrixWorld); st[k].push({ x: p.x, y: p.y, z: p.z, yaw: Math.atan2(z.x, z.z), sole: soleY(k) }); } }
  for (const k of ['L', 'R']) { const a = st[k]; let up = false;
    for (let f = 0; f < a.length; f++) { const h = a[f].sole; if (h > 0.012) up = true; else if (up && h < 0.0075) { up = false; const g = f < f0 - 1 && a[f + 1].sole < 0.0075 ? f + 1 : f; out.push({ f, k, h, x: a[g].x, z: a[g].z, yaw: a[g].yaw }); } } }
  s.feet = st; return out.sort((a, b) => a.f - b.f);
}
export function beforeRender(s, info) {
  const f = Math.round(T(s.now) * 30 - 0.5);
  if (!s.prints) { s.prints = findPrints(s).map((p, i) => { const pair = p.f > T(M.stamp) * 30 - 4, src = pair ? s.printArt.pair[p.k === 'L' ? 0 : 1] : s.printArt[p.k][Math.floor(i / 2) % 3], m = src.clone(); m.position.set(p.x, 0.0006 + i * 0.00005, p.z); m.rotation.y = p.yaw; m.renderOrder = -20 + i; s.scene.add(m); s.floor.hide.push(m); return { ...p, m, pair }; }); BT.pose(f); }
  for (const p of s.prints) { p.m.visible = f >= p.f; }
  squintFace(s, s.now); { const cast = !(f >= PRE * 30 + 79 && f <= PRE * 30 + 171); s.caster ??= (() => { const a = []; s.squint.head.traverse(m => { if (m.isMesh && m.castShadow) a.push(m); }); return a; })(); for (const m of s.caster) m.castShadow = cast; }          // while she holds him up, his handle would draw a dark stripe down her nose
  if (info.cam) { const c = s.camera, w = 0.0020; applyFraming(c, { ...info.cam }, 0, 0); c.position.set(info.cam.pos[0] + wobble(s.now * 0.7, 1) * w, info.cam.pos[1] + wobble(s.now * 0.8, 2) * w, info.cam.pos[2] - 0.012 * Math.min(s.now, 7.6)); c.up.set(0, 1, 0); c.lookAt(...info.cam.look); c.updateMatrixWorld(true); }
  s.look2fx.before(info.focusDist); for (const g of s.look2fx.gobos.values()) g.traverse(o => { if (/Gobo/.test(o.name) && o.isMesh) o.material.colorWrite = o.material.depthWrite = false; });
  LIFT.FACES2 = FACES2; LIFT.drape = drape; LIFT.THREE = THREE; LIFT.hook?.(s, info); if (!LIFT.draft) { s.sq.drawBehind(); s.floor.draw(info.focusDist); }
  const g = s.grade.uniforms; g.contrast.value = 0.42; g.saturation.value = 1.04;
}
// dusk outside: blue falling to a pale band behind rooftops
function duskSky() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 420);
  for (const [p, q] of [[0, '#16324f'], [0.40, '#2a5877'], [0.70, '#5c8fa3'], [0.88, '#a9bfb0'], [1, '#c9c8a2']]) k.addColorStop(p, q); g.fillStyle = k; g.fillRect(0, 0, 512, 420);
  g.filter = 'blur(3px)'; g.fillStyle = '#1b3644'; g.beginPath(); for (const [x, y] of [[-10, 430], [-10, 330], [70, 280], [150, 335], [190, 335], [190, 372], [300, 372], [300, 340], [385, 292], [470, 345], [530, 345], [530, 430]]) g.lineTo(x, y); g.fill();
  g.fillStyle = '#ffdf9a'; g.fillRect(66, 332, 13, 17); g.fillRect(398, 338, 13, 17); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
