// INSPECTOR SQUINT, the family: Wren and Mom (lib/char_wren.glb, lib/char_mom.glb, built by blender/library/squint_family.py).
//   export const characters = { ...SQUINT_CAST, ...FAMILY };     setup(s) { sculpt(s.wren); sculpt(s.mom); }
// After sculpt() they are ordinary rig characters: at(), pose(), expr(), tracks, walks, acting.js.  What is new, and opt-in:
//   pose({ handL: 'grip', handR: 'point' })          replacement hands: relax | open | point | grip | hold  (acting.js picks `point` by itself on a pointing arm)
//   pose({ wristL: [bend, side, twist] })            degrees; blended between frames like every other joint
//   grab(s.wren, 'L', worldPoint, { fingers, palm, pole, hand })      puts the palm on a point and turns the hand; the elbow follows
//   s.wren.face.hold = FACES.fib                     a sculpted expression that wins over expr() (null = back to expr / acting)
// Skin and clothes are one piece each, bent by the rig's own pivots, so no elbow, knee or shoulder joint shows.
import * as THREE from 'three';
import { clay } from './engine/clay.js';
import { faceParams } from './engine/face.js';

const V3 = THREE.Vector3, rad = d => d * Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, sat = x => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const FAMILY = {
  wren: { model: 'lib/char_wren', scale: 1.40, skin: '#C9A06A', leg: 0.565, height: 1.20, head: { type: 'box', w: 0.17, h: 0.22, d: 0.17 } },
  // the second Wren (blender/library/squint_wren2.py): three options, `look` = opt-in face and clothes settings read by sculpt()
  ...Object.fromEntries(['a', 'b', 'c'].map(v => ['wren2' + v, { model: 'lib/char_wren2_' + v, scale: 1.40, skin: '#C9A06A', leg: 0.530, height: 1.16, look: 'wren2' + v, head: { type: 'box', w: 0.17, h: 0.22, d: 0.17 } }])),
  // pilot 1 (22 Dec 2026): the same two models with warmer, livelier skin; Wren's puff is smaller than her head, Mom's head a little larger
  wren3: { model: 'lib/char_wren2_a', scale: 1.40, skin: '#C9A06A', leg: 0.530, height: 1.16, look: 'wren3', head: { type: 'box', w: 0.17, h: 0.22, d: 0.17 } },
  mom3: { model: 'lib/char_mom2', scale: 1.62, skin: '#C9A06A', leg: 0.79, height: 1.64, look: 'mom3', head: { type: 'box', w: 0.14, h: 0.20, d: 0.15 } },
  mom2: { model: 'lib/char_mom2', scale: 1.62, skin: '#C9A06A', leg: 0.79, height: 1.62, look: 'mom2', head: { type: 'box', w: 0.14, h: 0.20, d: 0.15 } },
  mom: { model: 'lib/char_mom', scale: 1.62, skin: '#C9A06A', leg: 0.79, height: 1.62, head: { type: 'box', w: 0.14, h: 0.20, d: 0.15 } },
};

// ------------------------------------------------------------------ soft clay strips for lids, brows and mouths (same idea as Squint's face; own copy, his file is his)
class Sheet {
  constructor(nu, nv, mat, parent, name) {
    this.nu = nu; this.nv = nv; const g = this.geo = new THREE.BufferGeometry(), idx = [], n = (nu + 1) * (nv + 1) * 3;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, mat); this.mesh.name = name; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; parent.add(this.mesh);
  }
  update(fn) { const p = this.geo.attributes.position; let k = 0; for (let j = 0; j <= this.nv; j++) for (let i = 0; i <= this.nu; i++) p.setXYZ(k++, ...fn(i / this.nu, j / this.nv)); p.needsUpdate = true; this.geo.computeVertexNormals(); }
}
// a roll of clay along curve(t) = [x, y], pressed onto the head: z comes from the head's own surface
class Roll extends Sheet {
  constructor(mat, parent, name, surf) { super(12, 32, mat, parent, name); this.surf = surf; }
  along(curve, thick, { taper = 0.5, flat = 0.75, sink = 0.25, lump = 0.10 } = {}) {
    const P = Array.from({ length: 33 }, (_, i) => curve(i / 32));
    this.update((u, v) => { const j = Math.round(v * 32), t = v * 2 - 1, end = Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 6)), r = thick * (1 - taper * Math.abs(t) ** 1.7) * end * (1 + lump * Math.sin(v * 17 + thick * 9e3)), c = P[j], a = P[Math.max(0, j - 1)], b = P[Math.min(32, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = -u * 6.28319;
      return [c[0] + nx * Math.cos(w) * r, c[1] + ny * Math.cos(w) * r, this.surf(c[0], c[1]) + (Math.sin(w) - sink) * r * flat]; });
  }
}
// eyelid over a ball of radius R.  edge = height of its rim as an angle (90 = wide open, 0 = half shut, -90 = shut)
class Lid extends Sheet {
  constructor(mat, parent, name, R, up, thick) { super(34, 16, mat, parent, name); this.R = R; this.up = up; this.thick = thick; }
  shape(edge, tilt = 0, arch = 0.12) {
    const { R, up, thick } = this, s = up ? 1 : -1;
    this.update((u, v) => { const th = Math.PI * (up ? u : 1 - u), c = Math.cos(th), sn = Math.sin(th), e0 = Math.max(-88, Math.min(96, edge + tilt * c - arch * 40 * (1 - sn))), roll = Math.min(1, v / 0.25);
      const ph = rad(s * mix(e0, 112, Math.max(0, (v - 0.12) / 0.88))), r = R * (1.006 + thick * Math.sin(roll * Math.PI / 2)); return [c * r, sn * Math.sin(ph) * r, sn * Math.cos(ph) * r]; });
  }
}
const mat = (name, color, rough = 0.86, o = {}) => clay(Object.assign(new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide }), { name }), o);
function irisTex(hex) {                                  // drawn once: dark ring, fibres, a lighter lower half
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), h = n / 2, col = new THREE.Color(hex), css = k => '#' + col.clone().multiplyScalar(k).getHexString(), G = g.createRadialGradient(h, h * 1.15, 0, h, h, h);
  G.addColorStop(0, css(2.1)); G.addColorStop(0.55, css(1.35)); G.addColorStop(0.82, css(0.8)); G.addColorStop(1, css(0.22)); g.fillStyle = G; g.fillRect(0, 0, n, n); let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 120; i++) { const a = rnd() * 6.283; g.strokeStyle = rnd() < 0.55 ? 'rgba(240,240,190,0.16)' : 'rgba(10,20,20,0.20)'; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(h + Math.cos(a) * h * 0.45, h + Math.sin(a) * h * 0.45); g.lineTo(h + Math.cos(a) * h * (0.7 + rnd() * 0.2), h + Math.sin(a) * h * (0.7 + rnd() * 0.2)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Skin only: brown stays brown and never turns red.  Last step of the skin's shader, in linear light: blue never falls under `b` of red (so a shaded cheek loses saturation
// instead of going rust red), green never under `k` of the way from blue to red, and the shadow side goes a little cool.
export function coolSkin(m, { k = 0.46, b = 0.36, cool = 0.25 } = {}) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (q, r) => { old.call(m, q, r); q.fragmentShader = q.fragmentShader.replace('#include <dithering_fragment>', `{ vec3 c = max(gl_FragColor.rgb, vec3(0.0)); float y = dot(c, vec3(0.30, 0.59, 0.11)), sh = 1.0 - smoothstep(0.02, 0.20, y); c = mix(c, y * vec3(0.97, 1.00, 1.03), sh * ${cool.toFixed(3)});
      if (c.r > c.b) { c.b = max(c.b, c.r * (${b.toFixed(3)} + 0.08 * sh)); c.g = max(c.g, c.b + (c.r - c.b) * ${k.toFixed(3)}); } gl_FragColor.rgb = c; }
      #include <dithering_fragment>`); }; m.customProgramCacheKey = () => key.call(m) + 'cool' + [k, b, cool]; m.needsUpdate = true; return m;
}
function cap(R, ang, m) { const g = new THREE.SphereGeometry(R, 40, 10, 0, Math.PI * 2, 0, ang); g.rotateX(Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv, w = R * Math.sin(ang); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w / 2 + 0.5, p.getY(i) / w / 2 + 0.5); return new THREE.Mesh(g, m); }

// ------------------------------------------------------------------ expressions.  lid: upper rim angle [her left, her right]; low: lower rim (90 = open); brow y in eye radii (0 = rest), tilt + = inner end up (worried)
//   mouth: w (half width), c (corners up +), s (skew), open (half height), teeth, x   all in eye spacings
export const FACES = {
  deadpan:    { look: [0, 0], lid: [24, 24], low: 62, browY: [0, 0], browT: [0, 0], mouth: { w: 0.36, c: -0.02 } },
  suspicious: { look: [-0.55, 0.02], lid: [2, 20], low: 30, lidT: -6, browY: [-0.34, 0.42], browT: [-0.20, 0.02], mouth: { w: 0.30, c: -0.05, s: 0.10, x: -0.08 } },
  caught:     { look: [0.72, -0.20], lid: [64, 64], low: 76, lidT: 4, browY: [0.34, 0.34], browT: [0.42, 0.42], pupil: 0.82, mouth: { w: 0.44, c: -0.03, open: 0.075, teeth: 1, x: 0.04 } },
  delighted:  { look: [0, 0.05], lid: [40, 40], low: 22, browY: [0.42, 0.42], browT: [0.05, 0.05], pupil: 1.12, mouth: { w: 0.62, c: 0.30, open: 0.20, teeth: 0.5 } },
  fib:        { look: [-0.62, 0.30], lid: [44, 40], low: 58, browY: [0.52, 0.46], browT: [0.12, 0.10], mouth: { w: 0.32, c: 0.10, s: 0.13, x: 0.07 } },
  fond:       { look: [0, 0], lid: [16, 16], low: 40, browY: [0.12, 0.12], browT: [0.12, 0.12], mouth: { w: 0.46, c: 0.16, s: 0.05 } },
  unimpressed: { look: [0, -0.06], lid: [6, 6], low: 58, browY: [-0.12, 0.26], browT: [-0.04, 0.02], mouth: { w: 0.34, c: -0.10, s: -0.04 } },
};
// per character, opt-in (spec.look): eyes = degrees each eye turns outward front on, brow = [height, width, thickness] in eye radii, lash = colour of the soft line on the lid's rim (it also draws the closed eye)
const WARM = { k: 0.42, b: 0.22, cool: 0.10 };          // coolSkin() limits for a warmer brown: hue never under about 30 degrees, so still far from the evidence red
// skin = its colour, skinClay = share of the clothes' dents and thumb prints it gets, puff = size of the hair puff, headScale
export const LOOKS = {
  wren2a: { eyes: 10, brow: [1.75, 1.62, 0.34], lash: '#3A3226', browColor: '#3A3226', drop: 0.0500, hem: true, cool: true },
  wren2b: { eyes: 10, brow: [1.72, 1.55, 0.32], lash: '#4A3D2B', browColor: '#54452F', drop: 0.0530, hem: true, cool: true },
  wren2c: { eyes: 10, brow: [1.75, 1.60, 0.30], lash: '#5A4E3A', browColor: '#85785C', drop: 0.0460, hem: true, cool: true },
  wren3: { eyes: 10, brow: [1.75, 1.62, 0.34], lash: '#3A3226', browColor: '#3A3226', drop: 0.0500, hem: true, cool: WARM, skin: '#B07A4C', skinClay: { dents: 0.30, prints: 0.35, colour: 0.12 }, puff: 0.70 },
  mom3: { eyes: 6, brow: [1.75, 1.55, 0.30], lash: '#3A3226', browColor: '#3A3226', cool: WARM, skin: '#B07A4C', skinClay: { dents: 0.30, prints: 0.35, colour: 0.12 }, headScale: 1.13 },
  mom4: { eyes: 6, brow: [1.75, 1.55, 0.30], lash: '#3A3226', browColor: '#3A3226', cool: WARM, skin: '#B07A4C', skinClay: { dents: 0.30, prints: 0.35, colour: 0.12 }, headScale: 1.24, neck: 0.022, slim: 0.80, elbows: 22, clogs: 0.82 },          // look fix 22 Dec: bigger head on a shorter neck, slimmer trousers, soft elbows (cold viewers: long neck, small head, huge legs, stiff)
  mom2: { eyes: 6, brow: [1.75, 1.55, 0.30], lash: '#3A3226', browColor: '#3A3226', cool: true },
};
export const FACES2 = {          // the second Wren: one lid, one brow, a mouth that never shows a row of teeth
  deadpan:    { look: [0, 0], lid: [26, 26], low: 58, lidT: -5, browY: [0, 0.06], browT: [-0.05, -0.05], mouth: { w: 0.44, c: -0.03, s: 0.02 } },
  suspicious: { look: [-0.55, 0.02], lid: [4, 24], low: 32, lidT: -7, browY: [-0.40, 0.55], browT: [-0.24, 0.02], mouth: { w: 0.36, c: -0.06, s: 0.12, x: -0.12 } },
  caught:     { look: [0.62, -0.12], lid: [66, 66], low: 76, lidT: 3, browY: [0.55, 0.62], browT: [0.36, 0.36], pupil: 0.84, mouth: { w: 0.26, c: -0.04, open: 0.085, x: 0.10 } },
  delighted:  { look: [0, 0.04], lid: [34, 34], low: 16, browY: [0.55, 0.62], browT: [0.06, 0.06], pupil: 1.12, mouth: { w: 0.62, c: 0.26, s: 0.05, open: 0.12, teeth: 0.4, x: 0.02 } },
};
export class ClayFace {
  constructor(ch, { skin, brow = '#37322C', line = '#37392B', eye = 1 } = {}) {
    const g = n => ch.group.getObjectByName(n), H = ch.head, lidM = mat('clay_lid', skin, 0.84, ch.look ? { ...ch.clayOpts, dents: 0, prints: 0, colour: 0.04 } : ch.clayOpts); this.ch = ch; this.mesh = new THREE.Object3D(); this.hold = null;
    this.surf = reliefOf(g('HeadMesh')); const browM = mat('clay_brow', brow, 0.85, ch.clayOpts), lineM = mat('clay_line', line, 0.9, { dents: 0.0004, prints: 0.0001 });
    this.wall = rad(ch.look?.eyes ?? 0); this.br = ch.look?.brow ?? [1.62, 1.18, ch.browThick ?? 0.24]; if (ch.look?.cool) coolSkin(lidM, ch.look.cool === true ? {} : ch.look.cool);
    const lashM = ch.lash || ch.look?.lash ? mat('clay_lash', ch.look?.lash ?? '#2E2A2A', 0.9, { dents: 0, prints: 0 }) : null; this.eyes = ['L', 'R'].map((n, i) => { const o = g('Eye' + n), d = o.userData, r = this.r = d.r, piv = new THREE.Group(), spin = new THREE.Group(); o.rotation.set(0, 0, 0); piv.scale.set(1, d.tall, d.squash); piv.rotation.y = rad(d.yaw); o.add(piv); piv.add(spin);
      const white = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshStandardMaterial({ name: 'eye_white', color: '#EFEBDC', roughness: 0.38 })), iris = cap(r * 1.012, 0.60 * eye, new THREE.MeshStandardMaterial({ name: 'eye_iris', map: irisTex(d.iris), roughness: 0.35 })), pupil = cap(r * 1.03, 0.30 * eye, new THREE.MeshStandardMaterial({ name: 'eye_pupil', color: '#0f1214', roughness: 0.25 }));
      const glint = new THREE.Mesh(new THREE.SphereGeometry(r * 0.095, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff4dc' })); glint.name = 'CatchLight'; piv.add(white, glint); spin.add(iris, pupil); for (const m of [white, iris, pupil]) m.receiveShadow = true;
      return { i, m: i ? -1 : 1, o, spin, pupil, glint, yaw: rad(d.yaw), up: new Lid(lidM, piv, 'LidUp' + n, r, true, 0.10), lo: new Lid(lidM, piv, 'LidLow' + n, r, false, 0.075), lash: lashM && new Sheet(30, 6, lashM, piv, 'Lash' + n), brow: new Roll(browM, H, 'Brow' + n, this.surf) }; });
    this.X = this.eyes[0].o.position.x; this.Y = this.eyes[0].o.position.y; this.my = this.Y - (ch.mouthDrop ?? 0.068);
    this.lipU = new Roll(lineM, H, 'LipUp', this.surf); this.lipD = new Roll(lineM, H, 'LipLow', this.surf);
    this.hole = new Sheet(26, 8, new THREE.MeshStandardMaterial({ name: 'mouth_dark', color: '#232226', roughness: 1, side: THREE.DoubleSide }), H, 'MouthHole'); this.teeth = new Sheet(26, 4, mat('clay_teeth', '#E9E3CF', 0.6, { dents: 0.0003, prints: 0, colour: 0.04 }), H, 'Teeth');
    this.shape(FACES.deadpan);
  }
  shape(f, blink = 0) {
    if (this.ch.look) for (const e of this.eyes) { const p = e.up.mesh.parent, d = e.o.userData; p.scale.set(1, d.tall * (1 - 0.10 * sat(blink)), d.squash * (1 - 0.16 * sat(blink))); }
    const { r, X } = this, b = Math.sin(sat(blink) * Math.PI / 2), l = f.look ?? [0, 0];
    for (const e of this.eyes) { const i = e.i, m = e.m, lid = f.lid[i] + l[1] * 14;
      e.spin.rotation.set(rad(-l[1] * 26), rad(l[0] * 32) - e.yaw * 0.8 + this.wall * m, 0, 'YXZ'); const p = f.pupil ?? 1; e.pupil.scale.set(p, p, 1);
      const shut = this.ch.look ? -20 : -40; e.up.shape(mix(lid, shut, b), (f.lidT ?? 0) * m * (1 - b)); e.lo.shape(mix(f.low, this.ch.look ? 21 : 42, b), 0, 0.10);
      e.lash?.update((u, v) => { const th = Math.PI * (m > 0 ? u : 1 - u) * 0.96, c = Math.cos(th) * m, sn = Math.sin(th), out = Math.max(0, c * m), a = v * 6.283, e0 = mix(lid, shut, b) + (f.lidT ?? 0) * m * (1 - b) * c - 4.8 * (1 - sn) - 1, q = r * 0.052 * (this.ch.look ? 1 + 1.1 * b : 1) * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.04)) ** 0.5 * (1 + 0.7 * out), R = r * (this.ch.look ? 1.065 + 0.055 * b : 1.065) + Math.cos(a) * q, ph = rad(Math.max(-88, Math.min(96, e0)) + Math.sin(a) * q / r * 57); return [c * R * (1 + 0.05 * out), sn * Math.sin(ph) * R, sn * Math.cos(ph) * R]; }); e.glint.position.set(-r * 0.30, r * 0.36, r * 0.93); e.glint.visible = lid > 14 && b < 0.4;
      const y0 = this.Y + r * (this.br[0] + (f.browY[i] ?? 0) * 0.62), w = r * this.br[1], t = f.browT[i] ?? 0; e.brow.along(u => { const s = u * 2 - 1; return [m * X * 1.04 + s * w, y0 - s * m * t * w * 0.62 - s * s * r * 0.24 - (s * m > 0 ? s * s * r * 0.10 : 0)]; }, r * this.br[2], { taper: 0.55 }); }
    const M = f.mouth, w = M.w * X * 1.3, x0 = (M.x ?? 0) * X, o = (M.open ?? 0) * X, c = (M.c ?? 0) * X, k = (M.s ?? 0) * X, mid = s => this.my + c * (s * s - 0.45) + k * s, open = o > X * 0.012, th = X * 0.055;
    const top = s => mid(s) + o * 0.55 * Math.sqrt(Math.max(0, 1 - s * s)), bot = s => mid(s) - o * 1.45 * Math.sqrt(Math.max(0, 1 - s * s)) ** 0.9;
    this.lipU.along(u => { const s = u * 2 - 1; return [x0 + s * w, open ? top(s) : mid(s)]; }, open ? th * 0.8 : th, { taper: 0.55, sink: 0.1, lump: 0.05 }); this.lipD.mesh.visible = this.hole.mesh.visible = open; this.teeth.mesh.visible = open && (M.teeth ?? 0) > 0.05;
    if (open) { const z = X * 0.012; this.lipD.along(u => { const s = u * 2 - 1; return [x0 + s * w, bot(s)]; }, th * 0.8, { taper: 0.55, sink: 0.1, lump: 0.05 });
      this.hole.update((u, v) => { const s = u * 2 - 1, x = x0 + s * w, y = mix(top(s), bot(s), v); return [x, y, this.surf(x, y) + z]; });
      if (this.teeth.mesh.visible) this.teeth.update((u, v) => { const s = (u * 2 - 1) * 0.93, x = x0 + s * w, y = mix(top(s), mix(top(s), bot(s), M.teeth >= 1 ? 0.94 : 0.42 * M.teeth / 0.5), v); return [x, y, this.surf(x, y) + z * (1.6 + 1.2 * Math.sin(v * Math.PI))]; }); }
  }
  // the interface of engine/face.js: words from expr() or blended numbers from acting.js, translated to clay
  set(st) { this.setParams(faceParams(st)); }
  setParams(P) {
    if (this.hold) { const l = this.hold.look ?? [0, 0]; return this.shape({ ...this.hold, look: this.hold.eyesFree ? [P.lookX, -P.lookY] : l }, P.shut > 0 && P.shut < 1 ? P.shut : 0); }
    const px = 1 / 128, o = P.open, lid = 30 + (P.eo - 1) * (P.eo > 1 ? 95 : 46) - P.lid * 44, happy = P.shut > 0.8 && P.arc === 'up', tk = o > 0.04 ? 1 : 0, br = y => -(y - P.brow) / 30;
    this.shape({ look: [P.lookX, -P.lookY], lid: [lid, lid], lidT: P.tilt * -26, low: happy ? 6 : 62 - P.lower * 120 - Math.max(0, P.mc) * 0.5, pupil: mix(1, P.pupil, 0.4), browY: [br(P.bR), br(P.bL)], browT: [-P.btR * 0.9, -P.btL * 0.9],
      mouth: { w: P.mw * px * 0.86 * (tk ? mix(1, P.vw, 0.8) : 1), c: P.mc * px * 0.75, s: P.ms * px * 0.7, open: (P.mh * 0.55 + o * 40 * P.vh * P.talk) * px, teeth: Math.max(P.mt, tk * 0.35) } }, happy ? 0.55 : P.shut);
  }
}
// front surface of the head as a height map in head space
function reliefOf(mesh) {
  const g = mesh.geometry, p = g.attributes.position, ix = g.index, N = 128, W = 0.115, y0 = -0.02, y1 = 0.26, Z = new Float32Array(N * N).fill(-1), at = (i, j) => Z[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))], q = [0, 1, 2].map(() => new V3());
  const gx = x => (x + W) / (2 * W) * (N - 1), gy = y => (y - y0) / (y1 - y0) * (N - 1);
  for (let t = 0; t < ix.count; t += 3) { for (let k = 0; k < 3; k++) q[k].fromBufferAttribute(p, ix.getX(t + k)); if (q[0].z < 0) continue; const X = q.map(v => gx(v.x)), Y = q.map(v => gy(v.y)), d = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2]); if (Math.abs(d) < 1e-9) continue;
    for (let j = Math.max(0, Math.ceil(Math.min(...Y))); j <= Math.min(N - 1, Math.max(...Y)); j++) for (let i = Math.max(0, Math.ceil(Math.min(...X))); i <= Math.min(N - 1, Math.max(...X)); i++) { const a = ((Y[1] - Y[2]) * (i - X[2]) + (X[2] - X[1]) * (j - Y[2])) / d, b = ((Y[2] - Y[0]) * (i - X[2]) + (X[0] - X[2]) * (j - Y[2])) / d, c = 1 - a - b; if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue; const z = a * q[0].z + b * q[1].z + c * q[2].z; if (z > Z[j * N + i]) Z[j * N + i] = z; } }
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < Z.length; i++) if (Z[i] < 0) { const x = i % N, y = Math.floor(i / N), v = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].filter(k => k > 0); if (v.length) Z[i] = v.reduce((a, b) => a + b) / v.length; }
  return (x, y) => { const u = gx(x), v = gy(y), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
}

// ------------------------------------------------------------------ one-piece clothes: every mesh called <Something>Skin is bent by the rig's own pivots
const BONES = ['TorsoMesh', 'LeftArm', 'LeftElbow', 'RightArm', 'RightElbow', 'LeftLeg', 'LeftKnee', 'LeftShoe', 'RightLeg', 'RightKnee', 'RightShoe'];
function skin(ch, m, G, nodes) {
  const { hip, hx, kn, an, sx, sy, sz, up, low, S } = G, A = rad(G.a), dir = s => new V3(s * Math.sin(A), -Math.cos(A), 0), bind = [], M = (x, y, z, r = 0) => new THREE.Matrix4().makeRotationZ(r).setPosition(x / S, y / S, z / S);
  bind.push(M(0, hip, 0)); const HEM = nodes.length > 11; for (const s of [1, -1]) { const d = dir(s); bind.push(M(s * sx, sy, sz, s * A), M(s * sx + d.x * up, sy + d.y * up, sz, s * A)); } for (const s of [1, -1]) bind.push(M(s * hx, hip, 0), M(s * hx, kn, 0), M(s * hx, an, 0));
  if (HEM) bind.push(M(0, hip + 0.075, 0)); const p = m.geometry.attributes.position, n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), v = new V3(), top = /^(Cardigan|Shirt|Tee|Collar|Buttons|Forearm|Towel)/.test(m.name), towel = /^Towel/.test(m.name), fore = /^Forearm/.test(m.name), wide = /^Trousers/.test(m.name), k = G.k;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i).multiplyScalar(S); const w = new Float32Array(12), s = v.x >= 0 ? 1 : -1, L = s > 0 ? 0 : 1;
    if (top) {
      const d = dir(s), q = v.clone().sub(new V3(s * sx, sy, sz)), t = q.dot(d), r = q.addScaledVector(d, -t).length(), a = fore ? 1 : ss(-0.045 * k, 0.075 * k, t) * (1 - ss(0.060 * k, 0.105 * k, r)) * (towel ? 0.35 : 1), e = ss(up - 0.055 * k, up + 0.045 * k, t);
      w[1 + L * 2] = a * (1 - e); w[2 + L * 2] = a * e; let rest = 1 - a;
      const lap = ss(hip + 0.03, hip - 0.055, v.y) * ss(-0.02, 0.06, v.z + 0.02) * (HEM ? 0.38 : 0.92), side = ss(-0.045, 0.045, v.x); w[5] += rest * lap * side; w[8] += rest * lap * (1 - side); const hb = HEM ? ss(hip + 0.13, hip - 0.01, v.y) : 0; w[0] += rest * (1 - lap) * (1 - hb); w[11] += rest * (1 - lap) * hb;       // the hem rides up on the thighs when she sits
    } else {
      const side = ss(-0.012, 0.012, v.x), h = ss(hip + 0.035, hip - 0.055, v.y), b = wide ? 0.075 : 0.05, c = ss(kn + b, kn - b, v.y), f = wide ? 0 : ss(an + 0.030, an - 0.012, v.y);
      w[0] = 1 - h; for (const [o, q] of [[5, side], [8, 1 - side]]) { w[o] += h * q * (1 - c); w[o + 1] += h * q * c * (1 - f); w[o + 2] += h * q * c * f; }
    }
    const o = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = o.reduce((a, j) => a + w[j], 0); o.forEach((j, c) => { I[i * 4 + c] = j; W[i * 4 + c] = w[j] / sum; });
  }
  m.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); m.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  const sk = new THREE.SkinnedMesh(m.geometry, m.material); sk.name = m.name; sk.castShadow = sk.receiveShadow = true; sk.frustumCulled = false; m.parent.add(sk); m.removeFromParent();
  sk.bind(new THREE.Skeleton(nodes, bind.map(b => b.invert())), new THREE.Matrix4()); return sk;
}

const skinClay = ch => { const k = ch.look.skinClay ?? { dents: 0.03, prints: 0, colour: 0.05 }; return { ...ch.clayOpts, colour: k.colour, dents: ch.clayOpts.dents * k.dents, prints: ch.clayOpts.prints * k.prints }; };
export const HANDS = ['relax', 'open', 'point', 'grip', 'hold'];
export function sculpt(ch, o = {}) {
  const g = n => ch.group.getObjectByName(n), root = g('Root'), f = root.userData.family, G = { hip: f[0], hx: f[1], kn: f[2], an: f[3], sx: f[4], sy: f[5], sz: f[6], up: f[7], low: f[8], a: f[9], S: f[10] }; G.k = G.up / 0.158; ch.dim = G;
  ch.look = LOOKS[o.look] ?? null; if (ch.look?.drop) ch.mouthDrop = ch.look.drop;
  ch.clayOpts = { tile: 0.13 / G.S, dents: 0.0042 / G.S, prints: 0.0013 / G.S, colour: 0.13, ...o.clay };
  ch.elbowL = g('LeftElbow'); ch.elbowR = g('RightElbow'); ch.kneeL = g('LeftKnee'); ch.kneeR = g('RightKnee'); ch.handL = g('LeftHand'); ch.handR = g('RightHand'); ch.bend = true; ch.legA = (G.hip - G.kn) / G.S; ch.legB = G.kn / G.S; ch._joints = null;
  const base = ch.joints(); base.push([ch.handL, 'arm'], [ch.handR, 'arm']);                        // wrists are smoothed with the arms
  const nodes = BONES.map(g), skins = []; if (ch.look?.hem) { ch.hem = new THREE.Object3D(); ch.hem.name = 'HemPivot'; ch.hem.position.y = 0.075 / G.S; g('TorsoMesh').add(ch.hem); nodes.push(ch.hem); } ch.group.traverse(m => { if (m.isMesh && /Skin$/.test(m.name)) skins.push(m); }); for (const m of skins) skin(ch, m, G, nodes);
  ch.group.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; for (const x of [].concat(m.material)) if (/^clay_/.test(x.name)) clay(x, ch.look && /skin/.test(x.name) ? skinClay(ch) : /skin/.test(x.name) ? { ...ch.clayOpts, colour: 0.07 } : /hair/.test(x.name) ? { ...ch.clayOpts, colour: 0.2 } : ch.clayOpts); } });
  if (ch.look?.skin) mats(ch, 'clay_skin').color.set(ch.look.skin);
  if (ch.look?.cool) coolSkin(mats(ch, 'clay_skin'), ch.look.cool === true ? {} : ch.look.cool);
  if (ch.look?.puff) { const p = g('PuffMesh'), k = ch.look.puff; p.scale.setScalar(k); p.position.y += 0.212 * (1 - k); p.position.z += -0.034 * (1 - k); ch.rest.get(p).s.copy(p.scale); ch.rest.get(p).p.copy(p.position); }          // shrinks toward the band it grows out of
  if (ch.look?.headScale) { ch.head.scale.setScalar(ch.look.headScale); ch.rest.get(ch.head).s.copy(ch.head.scale); }
  if (ch.look?.neck) { ch.head.position.y -= ch.look.neck / ch.scale; ch.rest.get(ch.head).p.copy(ch.head.position); }
  if (ch.look?.slim) ch.group.traverse(m => { if (!m.isMesh || m.material?.name !== 'clay_trousers') return;          // skinned: narrow each trouser leg round its own middle, in the mesh's bind space
    const g = m.geometry = m.geometry.clone(), P = g.attributes.position; g.computeBoundingBox(); const { min, max } = g.boundingBox, top = max.y - (max.y - min.y) * 0.16; let cx = 0, cz = 0, n = 0;
    for (let i = 0; i < P.count; i++) if (P.getY(i) < top) { cx += Math.abs(P.getX(i)); cz += P.getZ(i); n++; } cx /= n; cz /= n;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = mix(1, ch.look.slim, sat((top + (max.y - min.y) * 0.08 - y) / ((max.y - min.y) * 0.16))), x = P.getX(i), c = Math.sign(x) * cx; P.setX(i, c + (x - c) * k); P.setZ(i, cz + (P.getZ(i) - cz) * k); }
    P.needsUpdate = true; g.computeVertexNormals(); });
  if (ch.look?.clogs) ch.group.traverse(m => { if (!m.isMesh || m.material?.name !== 'clay_clog') return; const g = m.geometry = m.geometry.clone(), P = g.attributes.position; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new V3()), lo = g.boundingBox.min.y, k = ch.look.clogs;          // smaller slippers, still on the floor
    for (let i = 0; i < P.count; i++) P.setXYZ(i, c.x + (P.getX(i) - c.x) * k, lo + (P.getY(i) - lo) * k, c.z + (P.getZ(i) - c.z) * k); P.needsUpdate = true; g.computeVertexNormals(); });
  ch.face.mesh.removeFromParent(); ch.face = new ClayFace(ch, { ...(ch.look?.browColor && { brow: ch.look.browColor }), skin: '#' + mats(ch, 'clay_skin').color.getHexString(), ...o.face });
  // hands
  const parts = { L: {}, R: {} }; for (const [s, side] of [['L', 'Left'], ['R', 'Right']]) for (const h of HANDS) parts[s][h] = g(`${side}Hand_${h}`);
  ch.show = (s, kind) => { for (const h of HANDS) parts[s][h].visible = h === kind; }; ch.show('L', 'relax'); ch.show('R', 'relax');
  const pose = ch.pose, reset = ch.reset;
  const OUT = 11, rest = ch.rest; for (const [a, m] of [[ch.armL, 1], [ch.armR, -1]]) { const q = rest.get(a).q; q.setFromEuler(new THREE.Euler(0, 0, rad(OUT) * m, 'YXZ')); a.quaternion.copy(q); }      // wide clothes: an arm that hangs, hangs beside the cardigan and not inside it
  const clear = a => a && (a[1] ?? 0) < OUT + 3 && (a[1] ?? 0) > -8 ? [a[0], Math.max(a[1] ?? 0, mix(OUT, a[1] ?? 0, sat((Math.abs(a[0] ?? 0) - 25) / 45))), a[2]] : a;
  ch.pose = function (p = {}) { pose.call(this, p.armL || p.armR ? { ...p, ...(p.armL && { armL: clear(p.armL) }), ...(p.armR && { armR: clear(p.armR) }) } : p); for (const s of ['L', 'R']) { if (p['hand' + s]) this.show(s, p['hand' + s]); const w = p['wrist' + s], m = s === 'L' ? 1 : -1; if (w) this['hand' + s].rotation.set(rad(-(w[1] || 0)), rad((w[2] || 0) * m), rad(-(w[0] || 0) * m), 'YXZ'); } return this; };
  ch.reset = function () { reset.call(this); ch.show?.('L', 'relax'); ch.show?.('R', 'relax'); return this; };
  ch.showFinger = (s, k) => { if (k > 0.5 && !ch.last['hand' + s]) ch.show(s, 'point'); };              // acting.js points by itself on a straight raised arm
  return ch;
}
// look fix 22 Dec: arms that hang dead straight read as a mannequin.  Call in afterActing before hands are placed: adds `deg` to each elbow that the acting left nearly straight.
export function soften(ch, deg = ch.look?.elbows ?? 0) { if (!deg) return; for (const e of [ch.elbowL, ch.elbowR]) if (e.rotation.x > -rad(deg + 12)) e.rotation.x -= rad(deg) * sat((e.rotation.x + rad(deg + 12)) / rad(12)); ch.group.updateWorldMatrix(true, true); }
// call after the pose is final: the hem of a loose cardigan hangs down instead of sticking out behind when she bends (needs look.hem)
export function drape(ch, k = 0.85) { if (!ch.hem) return; const e = new THREE.Euler().setFromQuaternion(ch.torso.quaternion, 'YXZ'); ch.hem.rotation.set(-Math.max(-12, Math.min(62, e.x * 180 / Math.PI)) * k * Math.PI / 180, 0, -e.z * 0.5); ch.group.updateWorldMatrix(true, true); }
const mats = (ch, name) => { let r = null; ch.group.traverse(m => { if (m.isMesh && m.material.name === name) r = m.material; }); return r; };

// Put a palm on a world point.  fingers = direction the fingers run, palm = direction the palm faces (world vectors), pole = where the elbow points (world).
// off = the part of the hand that lands on the point, in hand lengths from the wrist [toward the palm, down the fingers]
export function grab(ch, s, point, { fingers = null, palm = null, pole = null, hand = 'grip', off = null } = {}) {
  const m = s === 'L' ? 1 : -1, arm = ch['arm' + s], el = ch['elbow' + s], hd = ch['hand' + s], G = ch.dim, HL = ch.name === 'mom' ? 0.108 : 0.098, [ox, oy] = off ?? (hand === 'grip' ? [0.26, 0.50] : hand === 'hold' ? [0.17, 0.52] : [0.12, 0.5]);
  ch.show(s, hand); ch.last['hand' + s] = hand; ch.group.updateWorldMatrix(true, true); const P = new V3(...point), sh = arm.getWorldPosition(new V3()), F = fingers ? new V3(...fingers).normalize() : P.clone().sub(sh).normalize(), N = palm ? new V3(...palm) : new V3(-m, 0, 0).applyQuaternion(ch.torso.getWorldQuaternion(new THREE.Quaternion())); N.addScaledVector(F, -N.dot(F)).normalize();
  const Y = F.clone().negate(), X = N.clone().multiplyScalar(-m), Zz = X.clone().cross(Y), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Zz));                 // hand space: fingers -y, palm -x (left) / +x (right), thumb +z
  const wrist = P.clone().addScaledVector(N, -ox * HL).addScaledVector(F, -oy * HL), T = arm.parent, tq = T.getWorldQuaternion(new THREE.Quaternion()).invert(), t = T.worldToLocal(wrist.clone()), L1 = G.up / G.S, L2 = G.low / G.S;
  const d = t.sub(arm.position), D = Math.min(d.length(), (L1 + L2) * 0.997), n = d.clone().normalize(), f = Math.acos(Math.max(-1, Math.min(1, (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2)))), pl = pole ? new V3(...pole).applyQuaternion(tq) : new V3(m * 0.7, -0.7, -0.3);
  const basis = (dir, e0) => { const e = e0.clone().addScaledVector(dir, -e0.dot(dir)).normalize(), h = dir.clone().cross(e); return new THREE.Matrix4().makeBasis(h, dir, e); }, v0 = new V3(0, -L1 - L2 * Math.cos(f), L2 * Math.sin(f)).normalize();
  arm.quaternion.setFromRotationMatrix(basis(n, pl).multiply(basis(v0, new V3(0, 0, -1)).transpose())); el.rotation.set(-f, 0, 0); ch.jset[s === 'L' ? 'eL' : 'eR'] = true;
  ch.group.updateWorldMatrix(true, true); hd.quaternion.copy(el.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(Q)); ch.group.updateWorldMatrix(true, true); return d.length() - (L1 + L2);       // > 0: the point is out of reach by that much
}
