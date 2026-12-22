// What tools/family-stills.mjs shoots.  `shared` runs once per page: the studio helper every sheet panel uses.
export const shared = `
  FAM.studio = (s, name, { yaw = 0, black = false, close = false, face = 'deadpan', pose = {}, H = 1.3, bg = '#7f9f9b' } = {}) => {
    const T = s.THREE; for (const k in s.bits) s.bits[k].visible = false; s.room.traverse(o => { if (o.isMesh) o.visible = false; }); for (const n of FAM.who) if (n !== name) s[n].group.visible = false; const c = s[name]; c.reset(); c.auto = { idle: 0, blink: false }; c.at(0, 0, yaw);
    c.pose({ armL: [3, 13, 0], armR: [3, 13, 0], elbows: 16, ...pose }); if (c.face.shape) { c.face.hold = null; c.face.shape(typeof face === 'string' ? FAM.FACES[face] : face); }
    c.group.updateWorldMatrix(true, true); const hy = c.dim ? c.headPos().y : H * 0.7, cy = close ? hy + 0.015 : H * 0.5, D = close ? 2.2 : 4.2, fov = close ? (close === true ? 19 : close) : 2 * Math.atan(H * 0.60 / D) * 180 / Math.PI;
    s.camera.position.set(0, cy + (close ? 0.02 : 0.18), D); s.camera.up.set(0, 1, 0); s.camera.fov = fov; s.camera.lookAt(0, cy, 0); s.camera.updateProjectionMatrix(); s.camera.updateMatrixWorld(true); s.famLight([0, 0, 0], { dome: 1.0, fill: 0.5, key: 17, exp: 1.18, at: [0, cy, 0], angle: close ? 0.16 : 0.40 }); s.soft.focus = D - 0.08; s.soft.lens = 0.003;
    s.scene.background = new T.Color(black ? '#fff' : bg); s.scene.overrideMaterial = black ? new T.MeshBasicMaterial({ color: '#000', side: T.DoubleSide }) : null; s.fx.bloom = !black; s.grade.uniforms.vignette.value = 0;
  };
  // a scene in the dusk kitchen: everybody hidden first, then the hook places who it needs
  FAM.kit = (s, { pos, look, fov = 30, focus = null, lens = 0.010, light = {}, at = [0, 0, 0] }) => { const T = s.THREE; s.fx.bloom = true; s.scene.overrideMaterial = null; s.grade.uniforms.vignette.value = 0.3; for (const k in s.bits) if (k !== 'Lamp') s.bits[k].visible = false; for (const n of FAM.who) { s[n].reset(); s[n].auto = { idle: 0, blink: false }; s[n].hide(); if (s[n].face.shape) s[n].face.hold = null; }
    s.camera.position.set(...pos); s.camera.up.set(0, 1, 0); s.camera.fov = fov; s.camera.lookAt(...look); s.camera.updateProjectionMatrix(); s.camera.updateMatrixWorld(true); s.soft.focus = new T.Vector3(...(focus ?? look)).distanceTo(s.camera.position); s.soft.lens = lens; s.famLight(at, light); };
  FAM.put = (s, n, x, z, yaw, y = 0) => { const c = s[n]; c.group.visible = true; return c.at(x, z, yaw, y); };
  FAM.local = (c, p) => c.group.localToWorld(new BT.stage.THREE.Vector3(...p).divideScalar(c.scale)).toArray(); FAM.dir = (c, d) => new BT.stage.THREE.Vector3(...d).applyQuaternion(c.group.quaternion).toArray();
  FAM.prop = (s, k, p, yaw = 0, tilt = [0, 0]) => { const b = s.bits[k]; b.visible = true; b.position.set(...p); b.rotation.set(tilt[0], yaw * Math.PI / 180, tilt[1], 'YXZ'); return b; };
  FAM.sq = { rest: { swell: 1.12, look: [0, 0.05], lid: 34, lidTilt: -6, low: 56, brow: { tilt: 0.1 }, mouth: { w: 0.046, curve: 0.18 } }, big: { swell: 1.6, look: [0.1, -0.5], lid: 60, low: 74, pupil: 1.05, mouth: { w: 0.022, curve: -0.15, thick: 0.0046 } } };`;
const studio = (name, who, o) => ({ name, cast: who, hook: `(s) => FAM.studio(s, ${JSON.stringify(who)}, ${JSON.stringify(o)})` });
export const jobs = [];
for (const v of 'abc') { const w = 'wren_' + v; jobs.push(studio(`var_${v}_front`, w, { yaw: 0, H: 1.38 }), studio(`var_${v}_three`, w, { yaw: 36, H: 1.38 }), studio(`var_${v}_black`, w, { yaw: 0, H: 1.38, black: true }), studio(`var_${v}_face`, w, { yaw: -14, close: true, face: 'suspicious' })); }
for (const [w, H] of [['wren', 1.3], ['mom', 1.72]]) {
  for (const [n, yaw] of [['front', 0], ['three', 36], ['side', 90]]) jobs.push(studio(`${w}_${n}`, w, { yaw, H }));
  for (const yaw of [0, 36]) jobs.push(studio(`${w}_black${yaw}`, w, { yaw, H, black: true }));
  for (const [f, yaw] of [['deadpan', -8], ['suspicious', -16], [w === 'mom' ? 'fib' : 'caught', 10], ['delighted', -10], ...(w === 'mom' ? [['caught', 10]] : [])]) jobs.push(studio(`${w}_face_${f}`, w, { yaw, face: f, close: w === 'mom' ? 13.5 : 15 }));
}

jobs.push({ name: 'lineup', cast: 'wren,mom,squint', wide: true, hook: s => { const F = FAM;
  F.kit(s, { pos: [-0.42, 1.06, 3.85], look: [-0.42, 0.86, 0], fov: 29.5, focus: [-0.4, 0.9, 0.12], lens: 0.014, at: [-0.45, 0, 0], light: { lamp: [0.62, 1.72, -0.95], key: 21, from: [-1.7, 2.2, 2.1], angle: 0.5 } });
  const q = F.put(s, 'squint', -1.05, 0.22, 14); q.pose({ armL: [4, 16, 0], armR: [-30, 30, -20], elbowL: 16, elbowR: 70, legL: 0, legR: 0 }); s.sqFace.set({ ...F.sq.rest, look: [0.25, 0.2] });
  const w = F.put(s, 'wren', -0.50, 0.05, -6); w.pose({ armL: [6, 12, 0], elbowL: 18, torso: [2, -4, 3], head: [-6, -20, 5], legL: 3, legR: -3, kneeL: 2, kneeR: 6 }); F.grab(w, 'R', [-0.80, 0.60, 0.20], { fingers: [-0.78, -0.55, 0.30], palm: [0.4, -0.8, -0.3], pole: [-0.4, -0.8, -0.6], hand: 'point', off: [0, 0.9] }); w.face.shape({ ...F.FACES.suspicious, look: [-0.7, -0.3] });
  const m = F.put(s, 'mom', 0.16, -0.10, -14); m.pose({ armL: [10, 14, 0], elbowL: 20, torso: [0, 3, -3], head: [-4, -12, -4], legL: 3, legR: -3 }); F.grab(m, 'R', F.local(m, [-0.150, 0.90, 0.045]), { fingers: F.dir(m, [0.35, -0.35, 0.85]), palm: F.dir(m, [0.9, 0.0, -0.4]), pole: F.dir(m, [-1, -0.1, -0.35]), hand: 'hold' }); m.face.shape({ ...F.FACES.fond, look: [-0.5, -0.25] }); } });
jobs.push({ name: 'pose-lift', cast: 'wren,squint', hook: s => { const F = FAM;
  F.kit(s, { pos: [0.10, 0.98, 2.55], look: [0.06, 0.70, 0], fov: 34, focus: [0.1, 0.9, 0.12], lens: 0.012, at: [0, 0, 0], light: { lamp: [-0.45, 1.52, -1.05], key: 16, from: [-1.3, 2.1, 2.0], angle: 0.42 } });
  const w = F.put(s, 'wren', -0.17, -0.02, 48); w.pose({ torso: [-7, 0, 0], head: [-3, -28, 6], legL: 10, legR: -10, kneeR: 3, kneeL: 2 }); w.face.shape({ ...F.FACES.unimpressed, look: [0.05, 0.05] });
  const o = F.local(w, [0, 0.66, 0.335]), q = F.put(s, 'squint', o[0], o[2], 26, o[1]); q.pose({ armL: [14, 62, 0], armR: [14, 62, 0], elbowL: 38, elbowR: 30, legL: 26, legR: -14, kneeL: 34, kneeR: 40, head: [-10, 6, 4], torso: [0, 0, 0] }); s.sqFace.set({ ...F.sq.big, look: [0.35, -0.55] });
  const h = F.local(w, [0, 0.66 + 0.140, 0.335]); for (const [k, m] of [['L', 1], ['R', -1]]) { const d = F.dir(w, [m, 0, 0]), n = F.dir(w, [-m, 0.0, 0.0]); F.grab(w, k, [h[0] + d[0] * 0.043, h[1], h[2] + d[2] * 0.043], { fingers: F.dir(w, [-m * 0.12, 0.10, 1]), palm: n, pole: F.dir(w, [m * 0.8, -1, -0.2]), hand: 'hold' }); } } });
jobs.push({ name: 'pose-doorway', cast: 'mom,squint', hook: s => { const F = FAM;
  s.obj('KitchenDoor_Pivot').rotation.y = -1.85; F.kit(s, { pos: [0.95, 1.10, 1.02], look: [-2.0, 0.80, 0.74], fov: 39, focus: [-1.75, 1.3, 0.75], lens: 0.012, at: [-1.95, 0, 0.75], light: { lamp: null, key: 19, from: [2.0, 2.2, 1.3], at: [0, 0.95, 0], angle: 0.5, rimFrom: [-1.2, 2.0, -1.8] } });
  s.famHall.position.set(-2.75, 1.75, 1.05); s.famHall.intensity = 1.3; const m = F.put(s, 'mom', -2.02, 0.75, 84); m.pose({ torso: [-5, 0, 0], head: [-9, 6, 3], legL: 5, legR: -5, kneeR: 4 }); m.face.shape({ ...F.FACES.suspicious, look: [0.22, -0.30], lid: [20, 28] });
  const b = F.local(m, [0, 0.92, 0.30]); F.prop(s, 'Basket', b, 84); for (const [k, e] of [['L', 1], ['R', -1]]) F.grab(m, k, F.local(m, [e * 0.258, 0.92 + 0.205, 0.31]), { fingers: F.dir(m, [e * -0.10, -0.18, 1]), palm: F.dir(m, [-e, 0, 0]), pole: F.dir(m, [e, -0.7, -0.6]), hand: 'hold' });
  const q = F.put(s, 'squint', -1.50, 0.90, 62); q.pose({ armL: [4, 16, 0], armR: [80, 10, 0], elbowL: 16, elbowR: 10, head: [14, 0, 0] }); s.sqFace.set({ ...F.sq.rest, look: [0, 0.4] }); } });
jobs.push({ name: 'pose-stool', cast: 'wren', hook: s => { const F = FAM;
  F.kit(s, { pos: [0.30, 0.98, 2.40], look: [0.30, 0.64, 0], fov: 34, focus: [0.3, 0.85, 0.1], lens: 0.012, at: [0.3, 0, 0], light: { lamp: [0.86, 1.46, -0.95], key: 16, from: [-1.3, 2.1, 2.0], angle: 0.42 } });
  F.prop(s, 'Stool', [0.30, 0, -0.04], 20); const w = F.put(s, 'wren', 0.30, -0.06, 14, -0.005); w.pose({ torso: [7, 0, -2], head: [-5, -20, 7], legL: 74, legR: 80, kneeL: 62, kneeR: 84 }); w.legL.rotation.y = 0.16; w.legR.rotation.y = -0.12; w.face.shape({ ...F.FACES.deadpan, look: [-0.75, 0.05], lid: [18, 18], browY: [-0.05, 0.2] });
  const b = F.local(w, [0.005, 0.622, 0.190]); F.prop(s, 'Bowl', b, 14, [0.10, 0]); for (const [k, e] of [['L', 1], ['R', -1]]) F.grab(w, k, F.local(w, [e * 0.098, 0.622 + 0.058 + (e > 0 ? -0.012 : 0.004), 0.232]), { fingers: F.dir(w, [-e * 0.9, 0.05, 0.62]), palm: F.dir(w, [-e * 0.62, 0, -0.75]), pole: F.dir(w, [e, -0.9, -0.1]), hand: 'hold' }); } });
jobs.push({ name: 'oldnew', cast: 'wren,dottie', wide: true, hook: s => { const F = FAM;
  F.kit(s, { pos: [-0.40, 0.92, 3.3], look: [-0.40, 0.66, 0], fov: 25, focus: [-0.4, 0.8, 0.1], lens: 0.012, at: [-0.4, 0, 0], light: { lamp: [0.55, 1.42, -0.95], key: 16, from: [-1.5, 2.1, 2.1], angle: 0.42 } });
  const d = F.put(s, 'dottie', -0.78, 0.05, 12); d.pose({ armL: [3, 13, 0], armR: [3, 13, 0], elbows: 14 }); d.face.set({ eyes: 'open', brows: 'neutral', mouth: 'smile' });
  const w = F.put(s, 'wren', -0.06, 0.05, -12); w.pose({ armL: [4, 12, 0], armR: [4, 14, 0], elbows: 18, head: [-1, -4, 4], legL: 3, legR: -3, kneeR: 5 }); w.face.shape(F.FACES.deadpan); } });

// hands at work, and the sheet panels that show them
const hands = (name, who, body) => jobs.push({ name, cast: who, hook: `s => { const F = FAM; F.studio(s, '${who}', { yaw: 0, H: 1.3 }); const w = s.${who}; ${body}; w.group.updateWorldMatrix(true, true); }` });
const cam = (p, l, f) => `s.camera.position.set(${p}); s.camera.fov = ${f}; s.camera.lookAt(${l}); s.camera.updateProjectionMatrix(); s.camera.updateMatrixWorld(true); s.soft.focus = 1.6; s.famLight([0, 0, 0], { dome: 1.0, fill: 0.5, key: 17, exp: 1.18, at: [${l}], angle: 0.2 })`;
hands('hand_point', 'wren', `w.at(0, 0, 35); w.pose({ armR: [84, 4, 0], elbowR: 4, handR: 'point', armL: [3, 13, 0], elbowL: 16, head: [0, -20, 0] }); w.face.shape(F.FACES.suspicious); ${cam('0.1, 0.9, 2.3', '0.06, 0.80, 0', 24)}`);
hands('hand_grip', 'wren', `F.prop(s, 'Mop', [-0.07, 0, 0.21], 0, [0, -0.17]); const b = s.bits.Mop; b.updateMatrixWorld(true); const at = y => b.localToWorld(new s.THREE.Vector3(0, y, 0)).toArray(), up = [-0.1, 1, 0]; F.grab(w, 'L', at(0.82), { fingers: [-0.55, 0, 0.83], palm: [-0.83, 0, -0.55], pole: [1, -0.8, -0.2], hand: 'grip' }); F.grab(w, 'R', at(0.62), { fingers: [0.60, 0, 0.80], palm: [0.80, 0, -0.60], pole: [-1, -0.8, -0.2], hand: 'grip' }); w.face.shape(F.FACES.unimpressed); ${cam('0.0, 0.9, 2.3', '0.02, 0.76, 0', 24)}`);
hands('hand_open', 'mom', `w.at(0, 0, 0); w.pose({ armL: [30, 20, 0], armR: [30, 20, 0], elbows: 84, handL: 'open', handR: 'open', wristL: [-30, 10, -70], wristR: [-30, 10, -70], head: [2, 8, 8] }); w.face.shape(F.FACES.fib); ${cam('0.0, 1.32, 2.9', '0.0, 1.22, 0', 25)}`);

// the rig test: untouched track, expr and acting; frames for a strip
for (const f of [62, 66, 70, 76, 80, 84, 95, 116, 132, 146, 158, 170]) jobs.push({ name: `rig_${String(f).padStart(3, '0')}`, cast: 'wren', wide: true, frame: f });
hands('hand_mom_point', 'mom', `w.at(0, 0, 30); w.pose({ armR: [80, 6, 0], elbowR: 6, handR: 'point', armL: [10, 30, 0], elbowL: 70, head: [-2, -16, 4] }); w.face.shape({ ...F.FACES.unimpressed, look: [-0.3, -0.2] }); ${cam('0.1, 1.32, 2.9', '0.08, 1.22, 0', 25)}`);
