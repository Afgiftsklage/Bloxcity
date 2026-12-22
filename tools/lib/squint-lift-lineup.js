// For tools/squint-lift-stills.mjs --js: both puppets at rest, side by side and front on, in the light of the lift test (lineup-v3.png)
globalThis.LIFT.hook = (s, info) => {
  const q = s.squint, w = s.wren, c = s.camera;
  for (const p of s.prints) p.m.visible = false;
  for (const ch of [q, w]) for (const n of ['torso', 'head', 'armL', 'armR', 'elbowL', 'elbowR', 'handL', 'handR', 'legL', 'legR', 'kneeL', 'kneeR', 'shoeL', 'shoeR']) { const o = ch[n], r = o && ch.rest.get(o); if (r) { o.position.copy(r.p); o.quaternion.copy(r.q); } }
  q.group.position.set(-0.25, 0, 0.05); q.group.quaternion.identity(); q.group.scale.setScalar(q.scale); w.group.position.set(0.17, 0, -0.05); w.group.quaternion.identity(); for (const k of ['L', 'R']) w.show(k, 'relax');
  for (const ch of [q, w]) for (const [k, m] of [['L', 1], ['R', -1]]) ch['arm' + k].rotateZ(m * 0.16);
  w.face.shape({ lid: [38, 38], low: 60, lidT: -3, browY: [0.02, 0.02], browT: [0, 0], look: [0, 0.05], mouth: { w: 0.36, c: -0.03, s: 0, x: 0 } }, 0);
  s.sq.update({ swell: 1.3, lid: 40, lidTilt: -2, low: 64, pupil: 1, look: [0, 0], gaze: 0, ownBlinks: true, blink: 0, brow: { y: 0.125, tilt: 0.05, thick: 0.0175 }, mouth: { w: 0.100, open: 0.012, curve: -0.12, tilt: 0 } });
  c.fov = 34; c.updateProjectionMatrix(); c.position.set(0.03, 0.80, 2.55); c.lookAt(0.03, 0.60, 0); c.updateMatrixWorld(true); info.focusDist = 2.52; s.scene.updateMatrixWorld(true);
};
