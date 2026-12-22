// INSPECTOR SQUINT, look test v2 (22 Dec 2026): the first picture of pilot 1, "WHO Walked on Mom's CLEAN Floor?", without the two humans.
// He has stepped off a squashed jam toast and marches across a mopped floor; every foot that lands leaves a jam print.  He stops, studies one crumb
// beside his own prints, straightens up satisfied and looks the wrong way while the last print squeezes out under his heel.
// Silent, no captions, no script.json; timeline.json is written by hand.  THE FILM IS FRAMES 75-374 (10 s): the first 2.5 s are run-up, so that at the film's
// first frame he is already mid-stride and the acting layer has a past to work with.  All times below are on the timeline's clock (film time + 2.5).
//   node tools/squint-stills.mjs out 75,150,225,300,374 --ep squint_look2        python3 tools/squint2-finish.py ...
import * as cam from '../../web/src/engine/cam.js';
import { applyFraming } from '../../web/src/engine/camera.js';
import { SQUINT2, Squint2, ShinyFloor, jamMaterial, clay2, CLAY2_M } from '../../web/src/squint2.js';
import { reach } from '../../web/src/squint-cast.js';
import { GAIT } from '../../web/src/engine/tracks.js';
import { SQUINT_CAST, SquintFace } from '../../web/src/squint-cast.js';
import { QUALITY } from '../../web/src/quality.js';
import { wobble, rad } from '../../web/src/engine/util.js';

QUALITY.look2.shadow.taps = 40;                          // a small puppet close to the lens: the usual 18 shadow samples showed as dots under the brow and the hand
const URLQ = new URLSearchParams(globalThis.location?.search ?? ''); export const SQ = globalThis.SQ ??= {};
export const characters = { squint: SQUINT2, ...(URLQ.has('v1') ? { old: SQUINT_CAST.squint } : {}) };      // ?v1: version 1 beside him, for the comparison sheet only
GAIT.strut = { name: 'strut', speed: 0.3, amp: 24, step: 0.205 };                 // the engine's walk with short, self-important steps
export const props = [{ name: 'sq', file: 'lib/prop_squint2.glb' }];
export const set = { model: 'lib/set_squint_kitchen.glb', noCast: /^(Wall_|Skirting|KitchenWin_|WinFrame|HallLampShade|Hall(Back|Side)|Floor)/, bounds: { x: [-2.4, 2.4], y: [0.05, 2.6], z: [-2.0, 3.0] } };
export const acting = { life: 0.8, gaze: 1, spring: 1 };

// ---- staging (metres).  Right to left, in an arc that swings toward the viewer: the trail leads the eye from the toast to his shoes.
const TOAST = [0.46, -0.50], END = [-0.18, 0.06], STEP = [-0.200, 0.125], CRUMB = [-0.045, 0.150];
const VIA = [[0.385, -0.38], [0.315, -0.28], [0.225, -0.18], [0.12, -0.085], [0.01, -0.01], [-0.09, 0.032]];
const STOP = 4.95, BOW = 5.45, UP = 9.45;
const strut = { torso: [-6, 6, 0], head: [12, 24, 2], armL: [-6, 9, 0], elbowL: 26 };
export const scene = {
  tracks: { squint: [
    { t: 0, at: TOAST, face: -30, pose: strut, look: null, swing: 0.75, gait: 'strut' },
    { t: STOP, at: END, via: VIA, leave: 0.1, pose: strut },
    { t: STOP + 0.25, face: 24, turn: 0.7, look: [0.0, 0.06, 0.55], pose: { torso: [16, 0, 0], head: [2, 0, 4], armL: [-20, 12, 0], elbowL: 40 }, blend: 0.6 },
    { t: BOW + 0.35, look: [0.06, 0.12, 0.60], pose: { torso: [50, 4, -4], head: [33, 0, -6], armL: [-46, 10, 0], elbowL: 62 }, blend: 0.95 },
    { t: 7.85, pose: { torso: [54, 5, -5], head: [38, 0, -13], armL: [-46, 10, 0], elbowL: 62 }, blend: 0.7 },
    { t: UP, pose: { torso: [-7, 0, 0], head: [10, 0, 0], armL: [-6, 10, 0], elbowL: 30 }, blend: 0.95, look: null },
    { t: 11.1, at: STEP, leave: 10.25, face: -34, look: [-1.5, 0.80, 1.1], pose: { torso: [-7, 3, 0], head: [9, 6, 0], armL: [-6, 10, 0], elbowL: 30 }, do: { name: 'nod', at: 11.6, amp: 0.55 } },
  ] },
  camera: [cam.seg('room', 0, 12.5, cam.take(cam.F([0.20, 0.50, 1.86], [0.165, 0.275, -0.05], { fov: 33.5, focus: 'squint' }), [{ move: 'push', to: cam.F([-0.04, 0.47, 1.80], [-0.055, 0.262, 0.0], { fov: 33.5, focus: 'squint' }), at: -0.5, dur: 10.5, ease: 'io' }]), { subject: 'squint' })],
};

const mj = u => u * u * u * (u * (6 * u - 15) + 10), cl = u => Math.min(1, Math.max(0, u)), mix = (a, b, k) => a + (b - a) * k;
// eased keys [time, value, settle?]; `settle` = a small damped overshoot after arriving
function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1]; let v = ks.at(-1)[1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, x] = ks[i - 1], [b, y] = ks[i]; v = mix(x, y, mj(cl((t - a) / (b - a)))); break; }
  for (let i = 1; i < ks.length; i++) { const [b, y, s] = ks[i], u = t - b; if (s && u > 0 && u < 1.8) v += (y - ks[i - 1][1]) * Math.exp(-4 * u) * Math.sin(u * 8.5) * s; }
  return v;
}

export function setup(s) {
  { const C = s.THREE.ShaderChunk; C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('i < 8; i++', 'i < 24; i++').replace('(float(i) + 0.5) / 8.0', '(float(i) + 0.5) / 24.0'); }
  const L = s.lib.sq, o = n => L.getObjectByName(n), T = s.THREE; s.sq = new Squint2(s);
  const put = (n, x, z, ry = 0, y = 0, sc = 1) => { const m = o(n); m.position.set(x, y, z); m.rotation.y = rad(ry); m.scale.setScalar(sc); return m; };
  put('Toast', TOAST[0] + 0.005, TOAST[1] - 0.02, 24, 0, 1.12); put('Crumb', CRUMB[0], CRUMB[1], 25, 0, 1.6);
  put('Stool', 0.505, -0.79, 12); put('Stool2', 0.98, -0.85, 40); put('PopBowl', 0.505, -0.79, 0, 0.503); put('Bucket', 0.215, -0.92, 0, 0, 0.92); const mop = put('Mop', 0.36, -0.90, 0); mop.rotation.set(rad(-5), 0, rad(-13)); put('Pendant', 0.12, -1.16, 0, 0.87, 1.0);
  clay2(L, CLAY2_M); clay2(s.room, { ...CLAY2_M, tile: 0.34, dents: 0.0032, prints: 0.0005, colour: 0.12 });
  const jam = s.jam = jamMaterial(); s.look2fx.seen.add(jam); for (const r of [L, s.squint.group]) r.traverse(m => { if (m.isMesh && m.material.name === 'jam') { m.material = jam; } });
  for (const n of ['LampBulb', 'LampShade', 'LampInner', 'LampTrim', 'LampCord']) o(n).castShadow = false;
  o('LampInner').material.emissiveIntensity = 1.5; const hl = s.obj('HallLampShade'); hl.material.emissiveIntensity = 1.15;
  const sky = s.mats.nightsky; sky.emissive.set('#fff'); sky.emissiveMap = duskSky(T); sky.emissiveIntensity = 0.85; sky.needsUpdate = true;
  { const w = s.obj('KitchenWin_Sky'), P = w.geometry.attributes.position, uv = w.geometry.attributes.uv; w.geometry.computeBoundingBox(); const b = w.geometry.boundingBox; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - b.min.x) / (b.max.x - b.min.x), (P.getY(i) - b.min.y) / (b.max.y - b.min.y)); }
  // prints: clones of one left and one right shoe print, put down where and when the feet really land (see findPrints)
  s.printSrc = { L: o('PrintL'), R: o('PrintR') }; o('PrintL').visible = o('PrintR').visible = false; s.prints = null;
  // lights: the pendant over the table (in the picture), a warm window-side lamp for his face, dusk through the window, the hall lamp
  const add = (l, p, t) => { l.position.set(...p); s.scene.add(l); if (l.target && t) { l.target.position.set(...t); s.scene.add(l.target); } return l; };
  s.pend = add(new T.SpotLight('#ffcb84', 1, 0, 1.12, 0.65, 2), [0.12, 0.92, -1.16], [0.14, 0, -0.70]); s.pend.castShadow = true; s.pend.shadow.mapSize.set(1024, 1024); s.pend.shadow.bias = -0.0012; s.pend.shadow.normalBias = 0.003; s.pend.shadow.camera.near = 0.5; s.pend.shadow.camera.far = 9; s.pend.shadow.radius = -0.03;
  s.pglow = add(new T.PointLight('#ffc67a', 1, 2.6, 2), [0.12, 0.84, -1.16]); s.hallL = add(new T.PointLight('#ffca86', 1, 3.0, 2), [-0.92, 0.72, -3.15]); s.fillL = add(new T.PointLight('#8fc3cf', 1, 4, 2), [1.25, 0.9, 1.2]);
  if (s.old) s.oldFace = new SquintFace(s.old);
  s.floor = new ShinyFloor(s, s.obj('Floor')); s.look2 = { hero: 0.8, behind: 1.0 };
  s.gtao.updateGtaoMaterial({ radius: 0.12, thickness: 0.25, scale: 1.1, samples: 24 }); s.gtao.updatePdMaterial({ radius: 13, samples: 24, rings: 2 }); s.gtao.blendIntensity = 0.85;          // everything here is a third of the usual size: contact shadows to match
}
export function base(s, c) {
  if (s.old && !SQ.old) s.old.hide();
  s.now = c.T; const q = s.squint, t = c.T;
  s.renderer.toneMappingExposure = 1.0; s.scene.environmentIntensity = 0.10; s.practical.intensity = 0; s.ceiling.intensity = 0; s.scene.background.set('#0d1a24');
  s.hemi.intensity = 0.13; s.hemi.color.set('#6a9dbd'); s.hemi.groundColor.set('#3a3830');
  s.key.color.set('#fff0da'); s.key.intensity = 34; s.key.angle = 0.30; s.key.penumbra = 1; s.key.position.set(-1.35, 1.85, 1.55); s.key.target.position.set(0.02, 0.18, -0.05);
  s.rim.color.set('#6fb2d6'); s.rim.intensity = 1.5; s.pend.intensity = 3.8; s.pglow.intensity = 0.55; s.hallL.intensity = 0.10; s.fillL.intensity = 0.55;
  // the right hand: holding his lapel while he struts, on his knee while he bows
  const down = key(t, [[BOW - 0.1, 0], [BOW + 0.75, 1], [UP - 0.55, 1], [UP + 0.45, 0]]);
  reach(q, 'R', [mix(-0.046, -0.085, down), mix(0.182, -0.085, down), mix(0.098, 0.165, down)], [-1, mix(-0.5, -0.2, down), -0.35]);
}
export const beats = [{ id: 'floor', shots: [{ pos: [0, 0.5, 2], look: [0, 0.3, 0] }] }];

function faces(s, t) {
  const swell = key(t, [[5.65, 1], [6.2, 1.40, 0.10], [6.5, 1.40], [7.1, 1.85, 0.06], [8.85, 1.85], [9.65, 1, 0.08]]), k = cl((swell - 1) / 0.85), sure = key(t, [[9.4, 0], [10.2, 1]]), see = key(t, [[4.65, 0], [4.9, 1]]);
  s.sq.update({ swell, lid: mix(mix(mix(10, 34, see), 13, sure), 66, k), lidTilt: mix(-6, 0, k), low: mix(mix(48, 38, sure), 74, k), pupil: mix(1, 1.18, k) * (1 - 0.10 * key(t, [[7.8, 0], [8.0, 1], [8.3, 1], [8.5, 0]])),
    look: [mix(-0.12 * sure, 0.42, k) + 0.10 * Math.sin(t * 2.3) * k, mix(-0.34 * sure, -0.70, k)], gaze: mix(mix(1, 0.6, sure), 0.45, k), ownBlinks: true, blink: Math.max(...[3.35, 5.15, 9.38, 10.95, 12.0].map(b => blinkAt(t - b))),
    brow: { tilt: mix(mix(0.10, 0.20, sure), 0.02, k), y: mix(mix(0.112, 0.118, sure) + 0.010 * see * (1 - k), 0.190, k) }, mouth: { w: mix(mix(0.100, 0.118, sure), 0.080, k), curve: mix(mix(-0.16, 0.16, sure), -0.10, k), skew: mix(0.10, 0.55, sure) * (1 - k), tilt: mix(0, 0.10, sure) } });
}
const blinkAt = u => u > 0 && u < 0.24 ? Math.sin(Math.PI * u / 0.24) : 0;

// Every print is found from the feet themselves: pose the whole film once (no drawing), note each frame where a shoe that was in the air is down again.
function findPrints(s) {
  const out = [], V = s.THREE.Vector3, sole = { L: s.squint.shoeL, R: s.squint.shoeR }, st = { L: [], R: [] };
  for (let f = 0; f < BT.frames; f++) { BT.pose(f); s.squint.group.updateWorldMatrix(true, true); for (const k of ['L', 'R']) { const p = sole[k].getWorldPosition(new V()), z = new V(0, 0, 1).transformDirection(sole[k].matrixWorld); st[k].push({ x: p.x, y: p.y, z: p.z, yaw: Math.atan2(z.x, z.z) }); } }
  for (const k of ['L', 'R']) { const a = st[k], base = Math.min(...a.map(p => p.y)); let up = false;
    for (let f = 0; f < a.length; f++) { const h = a[f].y - base; if (h > 0.006) up = true; else if (up && h < 0.0028) { up = false; let g = f; while (g < f + 6 && g + 1 < a.length && a[g + 1].y - base < 0.0030) g++; out.push({ f, k, x: a[g].x, z: a[g].z, yaw: a[g].yaw }); } } }
  s.feet = st; return out.sort((a, b) => a.f - b.f);
}
export function beforeRender(s, info) {
  if (!s.prints) { const f = Math.round(s.now * 30 - 0.5); s.prints = findPrints(s).map((p, i) => { const m = s.printSrc[p.k].clone(true); s.scene.add(m); m.position.set(p.x, 0.0004 + i * 0.00003, p.z); m.rotation.y = p.yaw; m.traverse(o => { o.castShadow = false; }); s.floor.hide.push(m); return { ...p, m }; }); BT.pose(f); }
  const f = Math.round(s.now * 30 - 0.5);
  for (const p of s.prints) { const u = f - p.f; p.m.visible = u >= 0; if (u >= 0) { const g = 1 - 0.14 * Math.exp(-u * 0.9) * Math.cos(u * 0.8); p.m.scale.set(g, 0.55 + 0.45 * (1 - Math.exp(-(u + 1) * 0.6)), g); } }      // full outline on the contact frame, then it fattens as the jam creeps out
  faces(s, s.now);
  if (info.cam) { const c = s.camera, w = 0.0022; applyFraming(c, { ...info.cam }, 0, 0); c.position.set(info.cam.pos[0] + wobble(s.now * 0.7, 1) * w, info.cam.pos[1] + wobble(s.now * 0.8, 2) * w, info.cam.pos[2]); c.up.set(0, 1, 0); c.lookAt(...info.cam.look); c.updateMatrixWorld(true); }
  s.look2fx.before(info.focusDist); for (const g of s.look2fx.gobos.values()) g.traverse(o => { if (/Gobo/.test(o.name) && o.isMesh) o.material.colorWrite = o.material.depthWrite = false; });      // the moonlight's shadow boards stand in the open doorway: shadow only
  SQ.hook?.(s, info); s.sq.drawBehind(); if (!SQ.nofloor) s.floor.draw(info.focusDist);
  const g = s.grade.uniforms; g.contrast.value = 0.40; g.saturation.value = 1.05;

}
// dusk outside: blue falling to a pale band behind rooftops
function duskSky(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 420);
  for (const [p, q] of [[0, '#16324f'], [0.40, '#2a5877'], [0.70, '#5c8fa3'], [0.88, '#a9bfb0'], [1, '#c9c8a2']]) k.addColorStop(p, q); g.fillStyle = k; g.fillRect(0, 0, 512, 420);
  g.filter = 'blur(3px)'; g.fillStyle = '#1b3644'; g.beginPath(); g.moveTo(-10, 430); g.lineTo(-10, 330); g.lineTo(70, 280); g.lineTo(150, 335); g.lineTo(190, 335); g.lineTo(190, 372); g.lineTo(300, 372); g.lineTo(300, 340); g.lineTo(385, 292); g.lineTo(470, 345); g.lineTo(530, 345); g.lineTo(530, 430); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
