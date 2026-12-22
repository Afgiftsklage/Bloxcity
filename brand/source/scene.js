import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
window.draw = (w, h, mode) => {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .92;
  const s = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.5;
  // small soft dents, so that it looks like modelling clay
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const x = R() * n, y = R() * n, q = 14 + R() * 46, a = (0.05 + R() * 0.13), k = R() < .5 ? 0 : 255; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); f.addColorStop(0, `rgba(${k},${k},${k},${a})`); f.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = f; g.fillRect(x + ox - q, y + oy - q, 2 * q, 2 * q); } }
  const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(.45, .45);
  const M = col => new THREE.MeshPhysicalMaterial({ color: col, roughness: .62, clearcoat: .12, clearcoatRoughness: .6, bumpMap: bump, bumpScale: 5 });
  const mesh = (geo, col, p) => { const m = new THREE.Mesh(geo, M(col)); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const ex = (shape, d, b) => { const e = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 10, curveSegments: 96 }); return e; };
  const logo = new THREE.Group(); s.add(logo);
  // crescent, open to the upper right
  // a tube whose thickness goes to nothing at both tips; the outer edge stays a true circle
  const RO = 2.12, a0 = 1.62, a1 = 5.95, NA = 260, NB = 64, vs = [], uv = [], ix = [];
  for (let i = 0; i <= NA; i++) { const t = i / NA, a = a0 + (a1 - a0) * t, w = .012 + .66 * Math.pow(Math.sin(Math.PI * t), .92), d = .012 + .44 * Math.pow(Math.sin(Math.PI * t), .7), rc = RO - w;
    for (let j = 0; j <= NB; j++) { const f = j / NB * Math.PI * 2, C = Math.cos(f), S = Math.sin(f), e = .82, q = rc + w * Math.sign(C) * Math.abs(C) ** e; vs.push(Math.cos(a) * q, Math.sin(a) * q, d * Math.sign(S) * Math.abs(S) ** e); uv.push(Math.cos(a) * q, Math.sin(a) * q); } }
  for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const p = i * (NB + 1) + j, q = p + NB + 1; ix.push(p, q, p + 1, q, q + 1, p + 1); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); mg.setIndex(ix); mg.computeVertexNormals();
  const mo = mesh(mg, '#ffc42e', logo); mo.material.side = THREE.DoubleSide; mo.position.z = -.25;
  // kite: four panels
  const K = new THREE.Group(); logo.add(K); K.position.set(.98, .72, .35); K.rotation.set(-.12, .22, -.5);
  const T = [0, 1.3], L = [-.86, .28], Q = [.86, .28], Bt = [0, -1.42], O = [0, .28], gp = .045;
  for (const [a, b, col] of [[T, L, '#ff5a4d'], [T, Q, '#22c3b5'], [Bt, L, '#22c3b5'], [Bt, Q, '#ff5a4d']]) { const cx = (a[0] + b[0] + O[0]) / 3, cy = (a[1] + b[1] + O[1]) / 3, sh = new THREE.Shape(); [O, a, b].forEach((p, i) => { const x = p[0] + (cx - p[0]) * .13, y = p[1] + (cy - p[1]) * .13; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }); sh.closePath(); mesh(ex(sh, .1, .075), col, K); }
  // tail with bows
  const pts = [[0, -1.3, .05], [.12, -1.85, .1], [-.2, -2.2, .12], [-.62, -2.42, .1], [-.98, -2.3, .1]].map(p => new THREE.Vector3(...p)), cv = new THREE.CatmullRomCurve3(pts); mesh(new THREE.TubeGeometry(cv, 80, .05, 12), '#fff3df', K);
  for (const [t, col] of [[.3, '#ff5a4d'], [.62, '#22c3b5'], [.95, '#ff5a4d']]) { const p = cv.getPoint(t), q = cv.getTangent(t), b = new THREE.Group(); b.position.copy(p); b.rotation.z = Math.atan2(q.y, q.x) + Math.PI / 2; K.add(b); for (const f of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(f * .25, .14); sh.lineTo(f * .25, -.14); sh.closePath(); const m = mesh(ex(sh, .05, .045), col, b); m.position.z = -.03; } mesh(new THREE.SphereGeometry(.085, 24, 16), col, b); }
  // stars
  const star = (x, y, q, z = 0) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? q * .52 : q; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } sh.closePath(); const m = mesh(ex(sh, q * .25, q * .22), '#fff3df', s); m.position.set(x, y, z); m.rotation.z = (x * 7 % 1) * .5; };
  const key = new THREE.DirectionalLight('#fff1da', 2.5); key.position.set(-3.5, 5, 7); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -.0004; key.shadow.normalBias = .02; Object.assign(key.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6 }); s.add(key);
  const rim = new THREE.DirectionalLight('#7fa8ff', 2.2); rim.position.set(6, 2, -2); s.add(rim);
  const cam = new THREE.PerspectiveCamera(22, w / h, .1, 100);
  if (mode === 'logo') { cam.position.set(0, 0, 15.3); logo.position.set(-.05, -.08, 0); star(-1.55, 2.05, .2); star(2.12, -1.05, .17); star(-2.05, -1.75, .13); }
  else { cam.position.set(0, 0, 13.2 ); logo.position.set(-1.86, 0, 0); logo.scale.setScalar(.335); star(2.1, .5, .1); star(2.55, -.42, .07); star(3.6, .55, .12); star(-3.1, .5, .09); star(-3.7, -.45, .12); for (const [x, y, q] of [[-3, 2, .12], [2, 1.9, .1], [.2, -2, .13], [-1.6, -1.7, .08], [3.6, -1.9, .1], [-3.9, -2, .09], [.4, 2.1, .08]]) star(x, y, q); }
  r.render(s, cam); const cv2 = r.domElement; cv2.id = 'gl'; document.getElementById('stage').appendChild(cv2);
};
