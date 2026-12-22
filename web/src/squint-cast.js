// INSPECTOR SQUINT cast: faces and helpers for lib/char_squint.glb and lib/char_memo.glb (built by blender/library/squint.py).
//   export const characters = SQUINT_CAST;                          // full v1 rig API: at(), pose(), walk() ... (bendy limbs)
//   setup(s) { s.face = { squint: new SquintFace(s.squint), memo: new MemoFace(s.memo) }; clayify(...) }
//   beforeRender: s.face.squint.set({ swell: 1.7, look: [0, -0.6], lid: 0.1, browY: 0.5, mouth: { w: 0.02, curve: -0.2 } })
// The old 2D face decal is switched off.  Eyelids, brows and mouths are soft clay shapes rebuilt from a few numbers per frame.
import * as THREE from 'three';
import { clay } from './engine/clay.js';

export const SQUINT_CAST = {
  squint: { model: 'lib/char_squint', scale: 0.86, skin: '#D9E6DC', bend: true, leg: 0.112 * 0.86, height: 0.54 * 0.86, head: { type: 'box', w: 0.264, h: 0.336, d: 0.05 } },
  memo: { model: 'lib/char_memo', scale: 1.06, skin: '#F4E08E', bend: true, leg: 0.142 * 1.06, height: 0.38 * 1.06, head: { type: 'box', w: 0.13, h: 0.05, d: 0.02 } },
};
const rad = d => d * Math.PI / 180, mixN = (a, b, k) => a + (b - a) * k;

// a grid surface whose points come from fn(u, v) -> [x, y, z]
class Sheet {
  constructor(nu, nv, mat, parent, name) {
    this.nu = nu; this.nv = nv; const g = this.geo = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, mat); this.mesh.name = name; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; parent.add(this.mesh);
  }
  update(fn) { const p = this.geo.attributes.position; let k = 0; for (let j = 0; j <= this.nv; j++) for (let i = 0; i <= this.nu; i++) { const q = fn(i / this.nu, j / this.nv); p.setXYZ(k++, q[0], q[1], q[2]); } p.needsUpdate = true; this.geo.computeVertexNormals(); }
}
// a soft roll of clay along a curve in the x/y plane, pressed a little flat
class Roll extends Sheet {
  constructor(mat, parent, name) { super(12, 30, mat, parent, name); }
  shape({ w, curve = 0, tilt = 0, thick = 0.004, x = 0, y = 0, z = 0, taper = 0.45, skew = 0, flat = 0.8 }) {
    const mid = t => { const s = t * 2 - 1; return [x + s * w / 2, y + curve * w * (s * s - 0.5) * 0.5 + s * tilt * w / 2 + skew * w * s * s * s * 0.25, z]; };
    this.update((u, v) => {
      const e = 0.0001, t = v, end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 8))), r = thick * (1 - taper * Math.pow(Math.abs(t * 2 - 1), 1.6)) * end;
      const c = mid(t), d1 = mid(t + e), d0 = mid(t - e), l = Math.hypot(d1[0] - d0[0], d1[1] - d0[1]) || 1, nx = -(d1[1] - d0[1]) / l, ny = (d1[0] - d0[0]) / l, a = -u * 6.28319;
      return [c[0] + nx * Math.cos(a) * r, c[1] + ny * Math.cos(a) * r, c[2] + Math.sin(a) * r * flat];
    });
  }
}
// an eyelid: a curved flap over the ball of radius R.  edge = height of its rim as an angle (90 = wide open, 0 = half shut, -90 = shut)
class Lid extends Sheet {
  constructor(mat, parent, name, R, up, thick = 0.075) { super(34, 16, mat, parent, name); this.R = R; this.up = up; this.thick = thick; }
  shape(edge, tilt = 0, arch = 0.12) {
    const { R, up, thick } = this, s = up ? 1 : -1;
    this.update((u, v) => {
      const th = Math.PI * (up ? u : 1 - u), c = Math.cos(th), sn = Math.sin(th);
      const e0 = Math.max(-88, Math.min(96, edge + tilt * c - arch * 40 * (1 - sn))), roll = Math.min(1, v / 0.25), end = 104;
      const ph = rad(s * mixN(e0, end, Math.max(0, (v - 0.12) / 0.88))), r = R * (1.004 + thick * Math.sin(roll * Math.PI / 2));    // the first rows roll over the rim, so the lid has a soft thick lip
      return [c * r, sn * Math.sin(ph) * r, sn * Math.cos(ph) * r];
    });
  }
}
const solid = (name, color, rough, opts) => clay(Object.assign(new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide }), { name }), opts);
const catchLight = (parent, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff6e2' })); m.name = 'CatchLight'; m.castShadow = false; parent.add(m); return m; };

// the iris gets fine fibres, a dark outer ring and a light inner glow (drawn once)
function irisTexture(P = ['#7fd0c0', '#45a9a4', '#1f7f88', '#0f4a58', '#0a3240']) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), h = n / 2;
  const base = g.createRadialGradient(h, h, 0, h, h, h); [0, 0.5, 0.80, 0.93, 1].forEach((q, i) => base.addColorStop(q, P[i]));
  g.fillStyle = base; g.fillRect(0, 0, n, n); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r0 = h * (0.42 + rnd() * 0.12), r1 = h * (0.66 + rnd() * 0.26); g.strokeStyle = rnd() < 0.6 ? `rgba(196,240,214,${0.10 + rnd() * 0.25})` : `rgba(8,52,66,${0.12 + rnd() * 0.25})`; g.lineWidth = 1.5 + rnd() * 3.5; g.beginPath(); g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0); const b = a + (rnd() - 0.5) * 0.10; g.lineTo(h + Math.cos(b) * r1, h + Math.sin(b) * r1); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function planarUV(mesh, r) { const p = mesh.geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / r / 2 + 0.5; uv[i * 2 + 1] = p.getY(i) / r / 2 + 0.5; } mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }

export class SquintFace {
  // layout 'lens' = mouth inside the glass under the eye; 'rim' = mouth on the lower rim
  constructor(ch, { layout = 'lens' } = {}) {
    this.ch = ch; const g = n => ch.group.getObjectByName(n); ch.face.mesh.visible = false; this.g = g; this.layout = layout;
    this.pivot = g('EyePivot'); this.spin = g('EyeSpin'); this.pupil = g('EyePupil'); this.p0 = this.pivot.position.clone(); this.s0 = this.pivot.scale.clone();
    const iris = g('EyeIris'); iris.geometry = iris.geometry.clone(); planarUV(iris, 0.0278); iris.material = new THREE.MeshStandardMaterial({ map: irisTexture(), roughness: 0.38 }); iris.castShadow = false; this.pupil.castShadow = false;
    const lid = solid('clay_lid', '#BFD6CB', 0.85), ink = solid('clay_brow', '#1B2438', 0.85, { dents: 0.002 });
    this.up = new Lid(lid, this.pivot, 'LidUp', 0.050, true); this.lo = new Lid(lid, this.pivot, 'LidLow', 0.050, false, 0.05);
    this.brow = new Roll(ink, g('Lens'), 'BrowRoll'); this.mouth = new Roll(ink, g('Lens'), 'MouthRoll'); this.catch = catchLight(this.pivot, 0.0050);
    const gl = g('LensGlass'); gl.castShadow = false; gl.renderOrder = 5; gl.material = new THREE.MeshPhysicalMaterial({ color: '#eefaf6', transparent: true, opacity: 0.07, roughness: 0.22, metalness: 0, envMapIntensity: 1.2, depthWrite: false, specularIntensity: 1 }); gl.material.name = 'lens_glass';
  }
  // swell 1 = resting, 1.72 = fills the lens    look [-1..1, -1..1]    lid / low: rim angle of the lids    browY / mouth in metres (character scale 1)
  set({ swell = 1, look = [0, 0], lid = 42, lidTilt = 0, low = 62, pupil = 1, eyeY = null, brow = {}, mouth = {}, blink = 0 }) {
    const k = Math.min(1, Math.max(0, (swell - 1.12) / 0.60)), rimMouth = this.layout === 'rim';
    this.pivot.scale.set(this.s0.x * swell, this.s0.y * swell, this.s0.z * mixN(1, 0.92, k) * swell);
    this.pivot.position.set(this.p0.x, this.p0.y + (eyeY ?? mixN(rimMouth ? -0.012 : 0.003, rimMouth ? -0.012 : -0.006, k)), this.p0.z);
    this.spin.rotation.set(rad(-look[1] * 30), rad(look[0] * 34), 0, 'YXZ'); this.pupil.scale.set(pupil, pupil, 1);
    const b = Math.sin(Math.min(1, Math.max(0, blink)) * Math.PI / 2);
    this.up.shape(mixN(lid, -34, b), lidTilt * (1 - b)); this.lo.shape(mixN(low, 38, b), 0, 0.10);
    this.catch.position.set(-0.0185, 0.0205, 0.0455); this.catch.visible = b < 0.5;
    this.brow.shape({ w: 0.074, curve: -0.34, tilt: 0, thick: 0.0082, x: 0, y: mixN(0.083, 0.106, k), z: mixN(0.013, 0.027, k), taper: 0.55, ...brow });
    const my = rimMouth ? -0.1165 : mixN(-0.065, -0.0895, k), mz = rimMouth ? 0.0235 : mixN(0.003, 0.010, k);
    this.mouth.shape({ w: 0.046, curve: 0.25, thick: 0.0040, taper: 0.5, ...mouth, y: my + (mouth.y ?? 0), z: mz + (mouth.z ?? 0) });
  }
}

export class MemoFace {
  constructor(ch) {
    this.ch = ch; const g = n => ch.group.getObjectByName(n); ch.face.mesh.visible = false; this.head = ch.head; this.h0 = ch.head.position.clone();
    const lid = solid('clay_lid2', '#F1DD9A', 0.88), ink = solid('clay_ink2', '#26303F', 0.85, { dents: 0.001 });
    this.eyes = ['L', 'R'].map(s => ({ s, pivot: g(`Eye${s}Pivot`), spin: g(`Eye${s}Spin`), pupil: g(`Eye${s}Pupil`), s0: g(`Eye${s}Pivot`).scale.clone(), up: new Lid(lid, g(`Eye${s}Pivot`), 'LidUp' + s, 0.0215, true, 0.09), lo: new Lid(lid, g(`Eye${s}Pivot`), 'LidLow' + s, 0.0215, false, 0.06), c: catchLight(g(`Eye${s}Pivot`), 0.0024), brow: new Roll(ink, ch.head, 'Brow' + s) }));
    this.mouth = new Roll(ink, ch.head, 'MemoMouth'); this.smear = g('JamSmear');
  }
  set({ look = [0, 0], lid = 20, lidTilt = 0, low = 60, pupil = 1, open = 1, slide = [0, 0], browY = 0, browTilt = 0, mouth = {}, blink = 0 }) {
    this.head.rotation.set(0, 0, 0); this.head.position.set(this.h0.x + slide[0], this.h0.y + slide[1], this.h0.z);        // the note is flat: the small face slides on it instead of turning
    const b = Math.sin(Math.min(1, Math.max(0, blink)) * Math.PI / 2);
    for (const e of this.eyes) { const m = e.s === 'L' ? 1 : -1; e.pivot.scale.set(e.s0.x * open, e.s0.y * open, e.s0.z * open);
      e.spin.rotation.set(rad(-look[1] * 32), rad(look[0] * 36), 0, 'YXZ'); e.pupil.scale.set(pupil, pupil, 1);
      e.up.shape(mixN(lid, -40, b), lidTilt * m * (1 - b)); e.lo.shape(mixN(low, 42, b), 0, 0.1); e.c.position.set(-0.0075, 0.0085, 0.0195); e.c.visible = b < 0.5;
      e.brow.shape({ w: 0.027, curve: -0.22, tilt: browTilt * m, thick: 0.0026, x: m * 0.031, y: 0.041 + browY, z: 0.0008, taper: 0.4 }); }
    this.mouth.shape({ w: 0.030, curve: 0, thick: 0.0027, y: -0.036, z: 0.0006, taper: 0.35, ...mouth });
  }
}

// Put a hand on a point (torso space, metres at character scale 1): bends the elbow by itself, `pole` = where the elbow points.
// Works on the bendy rig's own shoulder and elbow pivots, so it mixes with pose().
export function reach(ch, side, target, pole = [side === 'L' ? 1 : -1, -0.4, -0.3]) {
  const arm = side === 'L' ? ch.armL : ch.armR, elbow = side === 'L' ? ch.elbowL : ch.elbowR, hand = elbow.children.find(o => /Hand$/.test(o.name));
  const L1 = -elbow.position.y, L2 = -hand.position.y, V = THREE.Vector3, d = new V(...target).sub(arm.position), D = Math.min(d.length(), (L1 + L2) * 0.998), n = d.clone().normalize();
  const f = Math.acos(Math.max(-1, Math.min(1, (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
  const basis = (dir, el) => { const e = el.clone().addScaledVector(dir, -el.dot(dir)).normalize(), h = dir.clone().cross(e); return new THREE.Matrix4().makeBasis(h, dir, e); };
  const v0 = new V(0, -L1 - L2 * Math.cos(f), L2 * Math.sin(f)).normalize(), A = basis(v0, new V(0, 0, -1)), B = basis(n, new V(...pole));
  arm.quaternion.setFromRotationMatrix(B.multiply(A.transpose())); elbow.rotation.set(-f, 0, 0); ch.jset[side === 'L' ? 'eL' : 'eR'] = true; return hand;
}
// even-speed-ish curve through points, u = 0..1
export function curveAt(P, u) { const c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'centripetal'); return c.getPoint(Math.min(1, Math.max(0, u))).toArray(); }
export { Sheet, Roll, Lid, irisTexture, planarUV };            // shared with squint2.js (version 2)
