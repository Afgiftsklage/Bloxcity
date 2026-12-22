// INSPECTOR SQUINT, pilot 1 "WHO Walked on Mom's CLEAN Floor?": FRAME 1 and the cover, as one still (22 Dec 2026).  Not a film: nothing moves here.
// He struts right to left with his nose in the air; the squashed toast and his own red prints loop through the foreground and end under his shoe.
// Kitchen, light and clay come from episodes/squint_lift; this file only poses, dresses and frames.
//   node tools/squint-wren2-stills.mjs out tools/squint-cover-jobs.mjs --ss 1.5
import * as THREE from 'three';
import * as lift from '../squint_lift/shots.js';
import { jamPrint, jarGlass, Squint2 } from '../../web/src/squint2.js';
import { rad } from '../../web/src/engine/util.js';
export * from '../squint_lift/shots.js';
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ')), V = THREE.Vector3;
globalThis.SQ_JAW = true;                                      // read by the lift setup: the mouth is part of the rim

export const COVER = {
  cam: [0.035, 0.40, 1.56], look: [0.035, 0.207, 0], fov: 38.5, focus: 1.76,
  at: [-0.075, 0, -0.03], yaw: -50, head: { yaw: -20, up: 14, tilt: 7 },
  toast: [0.225, -0.015, 0.004, -24, 1.42],                     // x, z, y, turn, size
  trail: [[0.262, 0.215, -10, 'R'], [0.232, 0.375, -40, 'L'], [0.100, 0.500, -80, 'R'], [-0.055, 0.455, -112, 'L'], [-0.150, 0.315, -155, 'R'], [-0.115, 0.165, -185, 'L']],          // x, z, direction he walked, foot
};
export function setup(s) {
  lift.setup(s); s.prints = []; s.wren.group.visible = false; s.wren.at?.(9, 9);
  const o = n => s.lib.sq.getObjectByName(n) ?? s.lib.dress.getObjectByName(n), put = (n, x, y, z, ry = 0, sc = 1) => { const m = o(n); m.position.set(x, y, z); m.rotation.set(0, rad(ry), 0); m.scale.setScalar(sc); return m; }, C = COVER;
  { const T = put('Toast', C.toast[0], C.toast[2], C.toast[1], C.toast[3], C.toast[4]); T.scale.y *= 0.70; T.rotation.order = 'XYZ'; T.rotation.x = rad(9); }          // squashed, and tipped a little so that its jam faces us
  // the jam: jar near the edge of the table, glass you can see, seeds in it
  const jar = put('JamJar', 0.27, 0.66, -0.84, 24, 1.45), g = o('JarGlass'); g.material = jarGlass(); g.renderOrder = 5; s.look2fx.seen.add(g.material); g.castShadow = false;
  const seed = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0016, 8, 6), new THREE.MeshStandardMaterial({ name: 'seed', color: '#e6c878', roughness: 0.5 }), 70), d = new THREE.Object3D(); for (let i = 0; i < 70; i++) { const a = i * 2.39996, y = 0.017 + 0.044 * ((i * 0.7549) % 1); d.position.set(Math.sin(a) * 0.0414, y, Math.cos(a) * 0.0414); d.rotation.set(0, a, i * 1.1); d.scale.set(0.8, 1.35, 0.45); d.updateMatrix(); seed.setMatrixAt(i, d.matrix); } jar.add(seed);
  put('Knife', 0.10, 0.66, -0.80, 24, 1.25); put('Stool', 0.62, 0, -0.52, 12); put('PopBowl', 0.62, 0.503, -0.52); put('Stool2', 1.5, 0, -1.2); put('Bucket', 0.47, 0, -0.62, 0, 0.95); const mop = put('Mop', 0.50, 0, -0.60); mop.rotation.set(rad(-4), 0, rad(9)); put('CounterLamp', -0.31, 0.66, -1.16, 0, 0.80); put('Loaf', 0.02, 0.66, -1.30, -12, 0.9); put('LemonBowl', -0.62, 0.66, -1.10);
  s.cl.position.set(-0.31, 0.93, -1.10); s.pend.castShadow = true;
  // jam you can read: flat wet smears with seeds, and the same on his soles
  const art = { L: jamPrint(1, 21, { size: 0.185, sc: 0.56, wet: true, n: 512 }), R: jamPrint(-1, 24, { size: 0.185, sc: 0.56, wet: true, n: 512 }) }; C.trail.forEach(([x, z, yaw, k], i) => { const m = art[k].clone(); m.position.set(x, 0.0007 + i * 0.00005, z); m.rotation.y = rad(yaw); m.renderOrder = -20 + i; s.scene.add(m); s.floor.hide.push(m); s.look2fx.seen.add(m.material); });
  s.coverArt = art;
  for (const [n, m] of [['LeftSole', 1], ['RightSole', -1]]) { const so = s.squint.group.getObjectByName(n); so.scale.set(1.02, 1.0, 1.02); const sd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0034, 8, 6), seed.material, 16); for (let i = 0; i < 16; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 16), heel = i % 4 === 3; d.position.set(Math.cos(a) * q * 0.030, -0.0075, (heel ? -0.056 : 0.050) + Math.sin(a) * q * (heel ? 0.022 : 0.052)); d.rotation.set(0, a, 0); d.scale.set(1, 0.6, 1.7); d.updateMatrix(); sd.setMatrixAt(i, d.matrix); } so.add(sd); }
}
export function afterActing(s, t) { s.now = t - lift.PRE; }
export function strut(s) {
  const q = s.squint, C = COVER; q.group.visible = true; for (const n of ['torso', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'legL', 'legR', 'kneeL', 'kneeR', 'shoeL', 'shoeR']) { const o = q[n], r = o && q.rest.get(o); if (r) { o.position.copy(r.p); o.quaternion.copy(r.q); } }
  q.group.position.set(...C.at); q.group.quaternion.copy(E(0, C.yaw, 0)); q.group.scale.setScalar(q.scale);
  const leg = (k, hip, knee, foot) => { const m = k === 'L' ? 1 : -1; q['leg' + k].quaternion.copy(E(-hip, 0, m * 2)); q['knee' + k].quaternion.copy(E(knee, 0, 0)); q['shoe' + k].quaternion.copy(E(foot, m * 5, 0)); };
  leg('L', 40, 5, -24); leg('R', -20, 10, 14); q.torso.quaternion.copy(E(-7, 0, 0));
  const arm = (k, x, z, e) => { q['arm' + k].quaternion.copy(E(-x, 0, (k === 'L' ? 1 : -1) * z)); q['elbow' + k].quaternion.copy(E(-e, 0, 0)); }; arm('L', -34, 22, 34); arm('R', 46, 20, 62);
  q.head.quaternion.copy(E(-C.head.up + 7, C.head.yaw - C.yaw, C.head.tilt)); q.group.updateWorldMatrix(true, true);
  const v = new V(), low = n => { let y = 9; const o = q.group.getObjectByName(n), P = o.geometry.attributes.position; o.updateWorldMatrix(true, false); for (let i = 0; i < P.count; i += 2) y = Math.min(y, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); return y; };
  const lo = low('LeftSole'); if (s.rearKnee == null) { let best = 9; for (let k = 0; k <= 50; k += 1) for (const h of [-14, -20, -26]) { leg('R', h, k, 30); const d = Math.abs(low('RightSole') - lo) + Math.abs(h + 20) * 1e-5; if (d < best) { best = d; s.rearKnee = [h, k]; } } console.log('rear leg', s.rearKnee, best.toFixed(4)); } leg('R', s.rearKnee[0], s.rearKnee[1], 30);          // both feet on the floor: heel in front, toe behind q.group.position.y -= lo; q.group.updateWorldMatrix(true, true);
}
export function face(s, o = {}) { s.sq.update({ swell: 1.22, lid: 24, lidTilt: -8, low: 58, pupil: 1.05, look: [-0.40, 0.14], gaze: 0, ownBlinks: true, blink: 0, brow: { y: 0.128, tilt: -0.10, curve: -0.30, thick: 0.0185 }, mouth: { w: 0.125, open: 0.006, curve: 0.30, tilt: 0.10 }, ...o }); }
export function beforeRender(s, info) {
  const L = lift.LIFT, h = L.hook; s.prints ??= []; L.hook = (s2, i2) => { const c = s2.camera, C = COVER; s2.wren.group.visible = false; strut(s2); face(s2); c.fov = C.fov; c.updateProjectionMatrix(); c.position.set(...C.cam); c.up.set(0, 1, 0); c.lookAt(...C.look); c.updateMatrixWorld(true); i2.focusDist = C.focus;
    s2.key.position.set(-1.35, 1.95, 2.0); s2.key.target.position.set(0.02, 0.30, 0); s2.key.intensity = 30; s2.key.angle = 0.30; s2.hemi.intensity = 0.22; s2.hemi.color.set('#4f86bd'); s2.rim.intensity = 1.3; s2.pend.intensity = 4.5; s2.key.target.updateMatrixWorld(true); s2.key.updateMatrixWorld(true); s2.cl.intensity = 1.25; h?.(s2, i2); };
  try { lift.beforeRender(s, info); } finally { L.hook = h; }
}
