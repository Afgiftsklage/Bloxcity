// What tools/squint-wren2-stills.mjs shoots for the second Wren (sheets are put together by tools/squint-wren2-compose.py)
export const shared = `
  LIFT.clean = s => { s.squint.group.visible = true; s.room.visible = s.lib.sq.visible = s.lib.dress.visible = true; if (s.wasBg) s.scene.background = s.wasBg; s.fx.bloom = true; if (s.mom) s.mom.group.visible = false; s.wren.group.traverse(o => { if (o.isMesh && o.userData.m0) o.material = o.userData.m0; }); };
  // one puppet at rest, front on, others out of the way; the kitchen stays unless plain is given
  LIFT.solo = (s, info, { yaw = 0, face = 'deadpan', blink = 0, cam = [0, 0.66, 2.9], look = [0, 0.575, 0], fov = 27, plain = null, black = false, arms = {}, x = 0, z = -0.1, spread = 0.12, bend = 14 } = {}) => {
    const T = LIFT.THREE, q = s.squint, w = s.wren, c = s.camera; for (const p of s.prints) p.m.visible = false; q.group.visible = false; const R = d => d * Math.PI / 180;
    for (const n of ['torso', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'handL', 'handR', 'legL', 'legR', 'kneeL', 'kneeR', 'shoeL', 'shoeR']) { const o = w[n], r = o && w.rest.get(o); if (r) { o.position.copy(r.p); o.quaternion.copy(r.q); } }
    w.group.position.set(x, 0, z); w.group.rotation.set(0, R(yaw), 0); for (const [k, m] of [['L', 1], ['R', -1]]) { w['arm' + k].rotateZ(m * spread); w['elbow' + k].rotation.set(-R(bend), 0, 0); w.show(k, 'relax'); }
    if (arms) for (const k of ['L', 'R']) { const a = arms[k]; if (a) { w['arm' + k].quaternion.setFromEuler(new T.Euler(-R(a[0]), 0, (k === 'L' ? 1 : -1) * R(a[1]), 'YXZ')); w['elbow' + k].rotation.set(-R(a[2]), 0, 0); w.show(k, a[3] ?? 'relax'); if (a[4]) w['hand' + k].rotation.set(R(a[4][0]), R(a[4][1]), R(a[4][2])); } }
    LIFT.drape(w); w.face.shape(typeof face === 'string' ? LIFT.FACES2[face] : face, blink);
    c.fov = fov; c.updateProjectionMatrix(); c.position.set(...cam); c.lookAt(...look); c.updateMatrixWorld(true); info.focusDist = Math.hypot(cam[0] - x, cam[2] - z) - 0.06; s.scene.updateMatrixWorld(true);
    s.wasBg ??= s.scene.background; const hide = plain || black; s.room.visible = !hide; for (const r of [s.lib.sq, s.lib.dress]) r.visible = !hide; s.scene.background = hide ? new T.Color(black ? '#fff' : plain) : s.wasBg;
    w.group.traverse(o => { if (!o.isMesh) return; o.userData.m0 ??= o.material; o.material = black ? (LIFT.ink ??= new T.MeshBasicMaterial({ color: '#000', side: T.DoubleSide })) : o.userData.m0; }); s.fx.bloom = !black;
  };`;
const solo = (s, info, L, a) => L.solo(s, info, a), full = { cam: [0, 0.76, 3.3], look: [0, 0.645, -0.1], fov: 25.5 }, close = { cam: [0.02, 0.965, 1.55], look: [0, 0.965, 0], fov: 21.5 };
export const jobs = [];
for (const v of ['a', 'b', 'c']) for (const [n, a] of [['full', { ...full, yaw: 14 }], ['face', close]]) jobs.push({ name: `opt_${v}_${n}`, q: `wren=wren2${v}`, hook: solo, a });
// the chosen one
const C = 'wren=wren2a', studio = { plain: '#7f9f9b' }, st = { cam: [0, 0.74, 4.2], look: [0, 0.655, -0.1], fov: 20 };
const holdCam = (s) => { const c = s.camera, L = LIFT.THREE; c.position.set(-0.70, 1.60, 2.52); c.lookAt(0.01, 0.505, -0.34); c.updateMatrixWorld(true); };
jobs.push({ name: 'film_crouch', q: C, frame: 75 }, { name: 'hold_new', q: C, frame: 299, hook: holdCam }, { name: 'hold_old', frame: 299, hook: holdCam });
for (const [n, y] of [['front', 0], ['three', 38], ['side', 90]]) jobs.push({ name: `turn_${n}`, q: C, hook: solo, a: { ...st, ...studio, yaw: y } });
for (const [n, y] of [['front', 0], ['three', 38]]) jobs.push({ name: `black_${n}`, q: C, hook: solo, a: { ...st, black: true, yaw: y } });
for (const f of ['deadpan', 'suspicious', 'caught', 'delighted']) jobs.push({ name: `face_${f}`, q: C, hook: solo, a: { ...close, ...studio, yaw: 16, face: f } });
jobs.push({ name: 'face_shut', q: C, hook: solo, a: { ...close, ...studio, yaw: 16, blink: 1 } });
const OLD = { lid: [38, 38], low: 60, lidT: -3, browY: [0.02, 0.02], browT: [0, 0], look: [0, 0], mouth: { w: 0.36, c: -0.03, s: 0, x: 0 } };          // her face in the lift test
jobs.push({ name: 'old_black', hook: solo, a: { ...st, black: true, face: OLD } }, { name: 'old_face', hook: solo, a: { ...close, cam: [0.02, 1.0, 1.55], look: [0, 0.985, 0], face: OLD } });
// the ordinary engine walk, seen from her side
const walk = (s, info, L) => { const T = L.THREE, w = s.wren, c = s.camera; s.squint.group.visible = false; for (const q of s.prints) q.m.visible = false; s.wasBg ??= s.scene.background; s.room.visible = s.lib.sq.visible = s.lib.dress.visible = false; s.scene.background = new T.Color('#7f9f9b');
  w.group.position.set(0, w.group.position.y, -0.1); w.group.rotation.set(0, -72 * Math.PI / 180, 0); c.position.set(0, 0.74, 4.2); c.fov = 21; c.updateProjectionMatrix(); c.lookAt(0, 0.655, -0.1); c.updateMatrixWorld(true); info.focusDist = 4.2; s.scene.updateMatrixWorld(true); };
for (let i = 0; i < 8; i++) jobs.push({ name: `walk_${i}`, q: C, frame: 32 + i * 2, hook: walk });
// mother and daughter
const both = (s, info, L) => { const m = s.mom, T = L.THREE, R = Math.PI / 180, c = s.camera; L.solo(s, info, { x: -0.27, yaw: 10, z: -0.05, cam: [0.03, 0.98, 3.5], look: [0.03, 0.79, -0.1], fov: 31, face: 'deadpan', arms: { L: [4, 14, 16], R: [4, 14, 16] } }); m.group.visible = true; m.reset(); m.group.position.set(0.30, 0, -0.18); m.group.rotation.set(0, -10 * R, 0); for (const [k, q] of [['L', 1], ['R', -1]]) { m['arm' + k].rotateZ(q * 0.06); m['elbow' + k].rotation.set(-14 * R, 0, 0); m.show(k, 'relax'); }
  s.key.target.position.set(0.02, 0.85, -0.1); s.key.target.updateMatrixWorld(true); s.key.angle = 0.5; s.key.intensity = 62; s.key.position.set(-1.7, 2.6, 2.3); s.key.updateMatrixWorld(true);
  m.face.hold = null; m.face.shape({ ...L.FACES2.deadpan, browY: [0.1, 0.5], mouth: { w: 0.46, c: 0.07, s: 0.05 } }); m.group.updateWorldMatrix(true, true); };
jobs.push({ name: 'both', q: C + '&mom', hook: both });
