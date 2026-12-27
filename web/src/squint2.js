// INSPECTOR SQUINT v2 (22 Dec 2026): the character of lib/char_squint2.glb, his glass, and what the kitchen floor needs.
//   export const characters = { squint: SQUINT2 };                       // normal rig: tracks, acting layer and foot planting all work
//   setup(s)        { s.sq = new Squint2(s.squint); }
//   beforeRender(s) { s.sq.update({ swell, lid, brow, mouth ... }); }    // after the acting layer: it takes gaze, blinks and brow flashes from there
// What is his own: lids, brow and mouth (soft shapes rebuilt from a few numbers), arms and legs as ONE bent piece of clay (no joints),
// coat tails that hang when he bows, a glass lens the room shows through.
import * as THREE from 'three';
import { lensRect, floorRect, scissorRender, shadowsOnce } from './engine/speed.js';
import { clay } from './engine/clay.js';
import { Sheet, Roll, Lid, irisTexture, planarUV } from './squint-cast.js';

export const SQUINT2 = { model: 'lib/char_squint2', scale: 0.46, skin: '#D9E6DC', bend: true, leg: 0.30 * 0.46, height: 1.30 * 0.46, head: { type: 'box', w: 0.36, h: 0.70, d: 0.05 } };
export const CLAY2 = { v2: true, tile: 0.5, dents: 0.0038, prints: 0.00048, colour: 0.16, rough: 0.30, soft: 0.14 };       // for things built in rig units (scale 0.46)
export const CLAY2_M = { ...CLAY2, tile: 0.24 };                                                                              // the same thumbs on things built in metres
const V = THREE.Vector3, mix = (a, b, k) => a + (b - a) * k, sat = x => Math.min(1, Math.max(0, x)), sm = x => { x = sat(x); return x * x * (3 - 2 * x); }, rad = d => d * Math.PI / 180;
export function clay2(root, base = CLAY2, over = {}) { root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (/^clay_/.test(m.name)) clay(m, { ...base, ...(over[m.name] ?? {}) }); }); }

// one bent roll of clay from a to c with its bend at b (points in the group's space); `side` = the axis the joint turns on
class Tube extends Sheet {
  constructor(parent, mat, name, radius, seed) {
    super(28, 44, mat, parent, name); this.radius = radius; this.seed = seed; const n = this.geo.attributes.position.count;
    this.geo.setAttribute('restP', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); this.geo.setAttribute('restN', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const P = this.geo.attributes.restP, N = this.geo.attributes.restN; let k = 0;
    for (let j = 0; j <= 44; j++) for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.28319, r = radius(j / 44); P.setXYZ(k, Math.cos(a) * r + seed, -j / 44 * 0.30, Math.sin(a) * r); N.setXYZ(k++, Math.cos(a), 0, Math.sin(a)); }
  }
  bend(a, b, c, side) {
    const d1 = b.clone().sub(a), d2 = c.clone().sub(b), l1 = d1.length(), l2 = d2.length(), T1 = a.clone(), k = 0.62, p1 = b.clone().addScaledVector(d1, -k), p2 = b.clone().addScaledVector(d2, k), L = l1 + l2, s1 = l1 * (1 - k) / L, s2 = 1 - l2 * (1 - k) / L;
    const at = t => { if (t < s1) return a.clone().lerp(p1, t / s1); if (t > s2) return p2.clone().lerp(c, (t - s2) / (1 - s2)); const u = (t - s1) / (s2 - s1); return p1.clone().multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(p2, u * u); };
    const flex = Math.acos(Math.max(-1, Math.min(1, d1.dot(d2) / (l1 * l2 || 1)))), rows = [];
    for (let j = 0; j <= 44; j++) { const t = j / 44, p = at(t), tan = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize(), n = new V().crossVectors(tan, side).normalize(), bi = new V().crossVectors(n, tan); rows.push([p, n, bi, this.radius(t)]); }
    this.update((u, v) => { const [p, n, bi, r0] = rows[Math.round(v * 44)], a = -u * 6.28319, inn = Math.max(0, -Math.cos(a)), near = Math.exp(-(((v - (s1 + s2) / 2) / 0.10) ** 2));
      const r = r0 * (1 + 0.030 * Math.sin(3 * a + this.seed * 5 + v * 9) + 0.022 * Math.sin(v * 41 + 2 * a + this.seed) - near * flex * 0.10 * inn + near * flex * 0.10 * Math.max(0, Math.cos(a)) + near * flex * 0.05 * inn * Math.sin(v * 95));      // creases inside the elbow, a point outside
      return [p.x + (n.x * Math.cos(a) + bi.x * Math.sin(a)) * r, p.y + (n.y * Math.cos(a) + bi.y * Math.sin(a)) * r, p.z + (n.z * Math.cos(a) + bi.z * Math.sin(a)) * r]; });
  }
}

// a soft window reflection painted on the glass: two bent strips near the upper left rim, a faint one low right
function glint() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2); g.lineCap = 'butt'; g.filter = 'blur(2.5px)';
  const arc = (r, w, a0, a1, v) => { g.strokeStyle = `rgba(255,255,255,${v})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, rad(a0), rad(a1)); g.stroke(); };
  arc(213, 20, 199, 233, 0.95); arc(213, 20, 236, 252, 0.95); arc(188, 7, 203, 229, 0.45); g.filter = 'blur(5px)'; arc(222, 9, 22, 66, 0.40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A mouth that reads at phone size: a dark opening inside a soft ring of lid-coloured clay, so it stays clear against a dark room AND a pale one.
// Opt-in: new Squint2(s, { lips: true }), then update({ mouth: { w, open, curve, skew, tilt } })   open = half height, 0.004 = closed
class LipRing extends Sheet {
  constructor(parent, lipMat) { super(10, 56, lipMat, parent, 'LipRing'); this.hole = new Sheet(28, 8, new THREE.MeshStandardMaterial({ name: 'mouth_in', color: '#15181b', roughness: 1, envMapIntensity: 0, side: THREE.DoubleSide }), parent, 'MouthIn'); this.hole.mesh.castShadow = false; }
  shape({ w = 0.12, open = 0.004, curve = -0.1, skew = 0, tilt = 0, x = 0, y = -0.115, z = 0.034, thick = 0.0085 }) {
    const mid = s => y + curve * w * (s * s - 0.5) * 0.5 + s * tilt * w / 2 + skew * w * s * s * s * 0.25, up = s => mid(s) + open * 0.75 * Math.sqrt(Math.max(0, 1 - s * s)), lo = s => mid(s) - open * 1.25 * Math.sqrt(Math.max(0, 1 - s * s));
    const P = v => { const a = v * 6.28319, s = Math.cos(a); return [x + s * w / 2, Math.sin(a) >= 0 ? up(s) : lo(s)]; };
    this.update((u, v) => { const c = P(v), a = P(v - 0.004), b = P(v + 0.004), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, k = -u * 6.28319, r = thick * (0.80 + 0.35 * Math.max(0, -Math.sin(v * 6.28319)) + 0.10 * Math.sin(v * 31)); return [c[0] + nx * (Math.cos(k) * r + r * 0.55), c[1] + ny * (Math.cos(k) * r + r * 0.55), z + Math.sin(k) * r * 0.85]; });
    this.hole.update((u, v) => { const s = (u * 2 - 1) * 1.02; const q = Math.max(-1, Math.min(1, s)), a = up(q) + 0.002, b = lo(q) - 0.002; return [x + s * w / 2, a + (b - a) * v, z - 0.001]; });
  }
}
// The mouth stops floating: the rim itself has a jaw.  A lump of the rim's own clay fills the lowest part of the glass and grows out of the brass on both sides; the mouth is
// pressed into that lump.  Opt-in: new Squint2(s, { lips: true, jaw: true })     same mouth numbers as before
class Jaw extends Sheet {
  constructor(parent, mat) { super(48, 18, mat, parent, 'RimJaw'); }
  shape({ top = -0.112, sag = 0.016, bulge = 0.020, push = 0 }) {          // top = height of its upper edge in the middle, sag = how much higher it sits where it meets the rim
    const R = 0.192, edge = x => top + push + sag * (x / 0.15) ** 2 + 0.0022 * Math.sin(x * 60 + 1);
    let w = 0.10; for (let i = 0; i < 12; i++) w = Math.sqrt(Math.max(1e-4, R * R - edge(w) ** 2));
    this.update((u, v) => { const s = u * 2 - 1, x = w * Math.sin(s * Math.PI / 2), y1 = edge(x), y0 = -Math.sqrt(Math.max(0, R * R - x * x)), k = Math.max(0, (v - 0.22) / 0.78), y = y1 + (y0 - y1) * k ** 1.15, a = Math.min(1, v / 0.22), fat = Math.sqrt(Math.max(0, 1 - s ** 4));       // the first rows roll over the lip and back into the glass
      const face = 0.026 + bulge * fat * Math.sin(Math.PI * Math.min(1, 0.30 + k * 0.70)) + 0.0016 * Math.sin(x * 90 + y * 70); return [x, y + 0.006 * Math.sin(a * Math.PI), a < 1 ? -0.010 + (face + 0.010) * Math.sin(a * Math.PI / 2) : face]; });
  }
}
export class Squint2 {
  constructor(s, { lips = false, bg = 1, jaw = false, point = false } = {}) {
    const ch = this.ch = s.squint, g = this.g = n => ch.group.getObjectByName(n); this.s = s;
    ch.face.mesh.visible = false; ch.face = { mesh: ch.face.mesh, P: { lookX: 0, lookY: 0, shut: 0, brow: 0 }, setParams(P) { this.P = P; }, set() {} };      // the acting layer's face numbers land here
    ch.headR = 0.225; for (const k in ch.finger) ch.finger[k].scale.setScalar(0.001);
    // ---- one-piece limbs
    const mats = {}; ch.group.traverse(o => { if (o.isMesh && /^(Left|Right)(Arm|Leg)Mesh/.test(o.name) || /(Elbow|Knee)Ball$/.test(o.name)) { (mats[/Arm|Elbow/.test(o.name) ? 'arm' : 'leg'] ??= o.material); o.visible = false; o.scale.multiplyScalar(1e-4); const r = ch.rest.get(o); if (r) r.s.copy(o.scale); } });
    const coat = mats.arm.clone(), tro = mats.leg.clone(); coat.name = 'clay_sleeve'; tro.name = 'clay_leg'; for (const m of [coat, tro]) { m.side = m === coat ? THREE.DoubleSide : THREE.FrontSide; clay(m, { ...CLAY2, rest: true }); }
    const cap = (t, r) => r * Math.sqrt(sat(1 - (1 - sat(t / 0.09)) ** 2)), arm = t => cap(t, mix(0.040, 0.0335, sm(t * 1.6)) + 0.004 * sm((t - 0.72) / 0.28)), leg = t => cap(t + 0.02, mix(0.036, 0.0265, sm(t * 1.5)) + 0.008 * sm((t - 0.80) / 0.16));
    this.tubes = [['armL', 'elbowL', 'LeftHand', coat, arm, 0.1], ['armR', 'elbowR', 'RightHand', coat, arm, 0.7], ['legL', 'kneeL', 'LeftShoe', tro, leg, 1.3], ['legR', 'kneeR', 'RightShoe', tro, leg, 1.9]].map(([p, j, e, m, r, sd]) => ({ p: ch[p], j: ch[j], e: g(e), leg: /^leg/.test(p), t: new Tube(ch.group, m, 'Tube_' + p, r, sd) }));
    this.skirt = g('Skirt'); this.skirtM = g('SkirtMesh'); this.skirtM.geometry = this.skirtM.geometry.clone(); this.skirt0 = this.skirtM.geometry.attributes.position.array.slice(); this.lens = g('Lens');
    clay2(ch.group, CLAY2, { clay_brass: { colour: 0.12, dents: 0.0050, prints: 0.00026 }, clay_handle: { colour: 0.10 }, clay_coat: { prints: 0.00046 }, clay_lapel: { prints: 0.00062 } });
    // ---- the eye
    this.pivot = g('EyePivot'); this.spin = g('EyeSpin'); this.pupil = g('EyePupil'); this.pupil.material = new THREE.MeshStandardMaterial({ name: 'eye_pupil', color: '#07090b', roughness: 1, envMapIntensity: 0 }); this.p0 = this.pivot.position.clone(); this.s0 = this.pivot.scale.clone(); const R = this.R = 0.080;
    const iris = g('EyeIris'); iris.geometry = iris.geometry.clone(); planarUV(iris, 0.0404); iris.material = new THREE.MeshStandardMaterial({ map: irisTexture(['#9fb9b2', '#6f9896', '#486f76', '#29464f', '#182b33']), roughness: 0.30 }); iris.castShadow = this.pupil.castShadow = false;
    g('EyeBall').material = new THREE.MeshStandardMaterial({ name: 'eye_white', color: '#ece7d6', roughness: 0.34 });
    const solid = (name, color, o) => clay(Object.assign(new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide }), { name }), { ...CLAY2, ...o });
    const lid = solid('clay_lid', '#8FA69C', { dents: 0.002, prints: 0.0004 }), bag = solid('clay_bag', '#7E958D', { dents: 0.002, prints: 0.0004 }), ink = solid('clay_brow', '#12161B', { dents: 0.002, prints: 0.0002, colour: 0.06 });
    this.up = new Lid(lid, this.pivot, 'LidUp', R, true, 0.105); this.lo = new Lid(bag, this.pivot, 'LidLow', R, false, 0.085);
    this.brow = new Roll(ink, this.lens, 'BrowRoll'); this.mouth = new Roll(ink, this.lens, 'MouthRoll'); if (lips) { const brass = jaw && clay(Object.assign(new THREE.MeshStandardMaterial({ color: g('HeadMesh').material.color.clone(), roughness: g('HeadMesh').material.roughness, side: THREE.DoubleSide }), { name: 'clay_jaw' }), { ...CLAY2, colour: 0.12, dents: 0.0040, prints: 0.00020 });
      if (jaw) { this.jaw = new Jaw(this.lens, brass); this.lipM = clay(Object.assign(new THREE.MeshStandardMaterial({ color: g('HeadMesh').material.color.clone().multiplyScalar(0.86), roughness: 0.7, side: THREE.DoubleSide }), { name: 'clay_jawlip' }), { ...CLAY2, colour: 0.08, dents: 0.0016, prints: 0.0001 }); }
      this.lips = new LipRing(this.lens, jaw ? this.lipM : lid); this.mouth.mesh.visible = false; }
    this.catch = new THREE.Mesh(new THREE.PlaneGeometry(0.0125, 0.0165), new THREE.MeshBasicMaterial({ color: '#fff2d8' })); this.catch.name = 'CatchLight'; this.pivot.add(this.catch); if (jaw) this.pivot.remove(this.catch);          // the square window light bites a notch out of the iris; the small round one stays
    // ---- the glass.  Back: a real refracting surface, so the room behind bends toward the rim.  Milk: a pale bloom in the middle that carries the face
    // and fades out before the rim.  Front: only reflections.
    const back = g('GlassBack'), milk = g('GlassMilk'), front = g('GlassFront');
    this.bg = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });      // the room WITHOUT him (three's own transmission also bent his eye, mouth and rim: three mouths)
    this.glass = back.material = new THREE.ShaderMaterial({ name: 'lens_back', side: THREE.DoubleSide, uniforms: { tBg: { value: this.bg.texture }, tint: { value: new THREE.Color('#e2f1ec') } },
      vertexShader: `varying vec4 vS; varying float vR; varying vec2 vP; void main(){ float r = length(position.xy) / 0.186, k = -(1.15 + 1.7 * r * r * r); vR = r; vP = position.xy / 0.186;
        vS = projectionMatrix * modelViewMatrix * vec4(position.xy * (1.0 - k), position.z, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D tBg; uniform vec3 tint; varying vec4 vS; varying float vR; varying vec2 vP; void main(){ vec2 uv = clamp(vS.xy / vS.w * 0.5 + 0.5, 0.002, 0.998);
        vec3 c = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + 0.5) / 8.0) * 0.0055; c += min(texture2D(tBg, uv + vec2(cos(a), sin(a) * 0.5625) * d, 0.6).rgb, vec3(4.0)); }
        c = c / 8.0 * tint * 1.35; float e = smoothstep(0.80, 1.0, vR); c *= 1.0 - 0.45 * e; c += vec3(0.16, 0.22, 0.22) * smoothstep(0.88, 0.96, vR) * smoothstep(1.0, 0.96, vR) * (0.35 + 0.65 * smoothstep(-0.4, 0.9, -vP.x + vP.y));      // the thick edge of the glass: a dark band with a thin bright line in it
        gl_FragColor = vec4(c, 1.0); }` });
    this.milk = milk.material = new THREE.MeshStandardMaterial({ name: 'lens_milk', color: '#c6d6cf', emissive: '#8fa8a0', emissiveIntensity: 0.16, roughness: 0.75, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.6 });
    this.uMilk = { value: new THREE.Vector3(0.50, 0.05, 0.180) };
    milk.material.onBeforeCompile = q => { q.uniforms.uMilk = this.uMilk; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position.xy;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; uniform vec3 uMilk;').replace('#include <color_fragment>', '#include <color_fragment>\n float mr = length(vR); diffuseColor.a = uMilk.x * (1.0 - smoothstep(uMilk.y, uMilk.z, mr));'); };
    front.material = new THREE.MeshPhysicalMaterial({ name: 'lens_front', color: '#dff0ec', transparent: true, opacity: 0.05, roughness: 0.10, depthWrite: false, envMapIntensity: 0.6, specularIntensity: 0.6 });
    const gl = new THREE.Mesh(front.geometry.clone(), this.glintM = new THREE.MeshBasicMaterial({ map: glint(), color: '#dfeef0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); planarUV(gl, 0.186); gl.name = 'GlassGlint'; gl.position.z = 0.002; front.parent.add(gl);
    back.renderOrder = 0; milk.renderOrder = 1; front.renderOrder = 6; gl.renderOrder = 7; this.back = back; this.mk = milk; this.front = front; this.gl = gl;
    for (const m of [back, milk, front, gl]) { m.castShadow = false; m.receiveShadow = false; }
    const seen = s.look2fx?.seen; if (seen) for (const m of [front.material, milk.material]) seen.add(m);            // the glass keeps its own shading
    // point: true (look fix 22 Dec): a gesture is a point.  When an arm is raised or held out (hand more than ~55 deg from hanging) the mitten closes to a fist and one
    // index finger of the same clay sticks out along it, so cold viewers see WHERE he points.  Off while he is lifted off the floor, and for a side in this.noPoint (e.g. holding the mop).
    if (point) this.fingers = ['L', 'R'].map(k => { const h = g(k === 'L' ? 'LeftHand' : 'RightHand'), f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, 0.040, 6, 14), h.material); f.name = (k === 'L' ? 'Left' : 'Right') + 'PointFinger'; f.position.set(0, -0.076, 0.010); f.visible = false; f.castShadow = true; h.add(f); return { k, h, f, s0: h.scale.y }; });
    this.noPoint = {};
  }
  // swell 1 = rest .. 1.85 = fills the glass    lid: rim angle of the upper lid (90 open, 0 half shut)    everything else adds to the acting layer's numbers
  update({ swell = 1, lid = 14, lidTilt = -5, low = 50, pupil = 1, look = [0, 0], gaze = 1, brow = {}, mouth = {}, blink = 0, ownBlinks = false } = {}) {
    const ch = this.ch, P = ch.face.P, k = sat((swell - 1) / 0.85);
    this.pivot.scale.set(this.s0.x * swell, this.s0.y * swell, this.s0.z * mix(1, 0.86, k) * swell);
    this.pivot.position.set(this.p0.x, this.p0.y + mix(0.014, 0.024, k), this.p0.z);
    this.spin.rotation.set(rad(-(look[1] + P.lookY * gaze) * 27), rad((look[0] + P.lookX * gaze) * 30), 0, 'YXZ'); this.pupil.scale.set(pupil, pupil, 1);
    const b = Math.sin(sat(ownBlinks ? blink : Math.max(blink, P.shut)) * Math.PI / 2);
    this.up.shape(mix(lid, -40, b), lidTilt * (1 - b), 0.10); this.lo.shape(mix(low, 44, b), 0, 0.08);
    this.catch.position.set(-0.026, 0.022, 0.0790); this.catch.rotation.set(-0.25, -0.30, 0.05); this.catch.visible = b < 0.4 && lid > -8;
    const bw = { w: 0.150, curve: mix(-0.10, -0.34, k), tilt: mix(0.10, 0.02, k), thick: 0.0160, x: 0, y: mix(0.112, 0.190, k), z: mix(0.052, 0.046, k), taper: 0.42, flat: 0.75, ...brow }; bw.y += (P.brow || 0) * 0.0007 * (1 - k); this.brow.shape(bw);
    if (this.jaw) { const o = mouth.open ?? 0.004, t = mix(-0.108, -0.126, k); this.jaw.shape({ top: t, bulge: mix(0.022, 0.020, k), push: Math.min(0.012, o * 0.30) }); this.lips.shape({ thick: 0.0068, ...mouth, w: (mouth.w ?? 0.11) * mix(1, 0.88, k), open: o * mix(0.80, 0.55, k), y: mix(-0.146, -0.156, k) + (mouth.y ?? 0), z: 0.0485 + Math.min(0.006, o * 0.25) }); }
    else if (this.lips) this.lips.shape({ ...mouth, y: mix(-0.116, -0.150, k) + (mouth.y ?? 0), z: mix(0.034, 0.030, k) }); else this.mouth.shape({ w: 0.100, curve: -0.16, thick: 0.0108, taper: 0.45, x: 0, flat: 0.8, ...mouth, y: mix(-0.112, -0.150, k) + (mouth.y ?? 0), z: mix(0.030, 0.026, k) + (mouth.z ?? 0) });
    // coat tails hang: they undo most of a bow, and twist a little with the stride
    const e = new THREE.Euler().setFromQuaternion(ch.torso.quaternion, 'YXZ'), a = o => new THREE.Euler().setFromQuaternion(o.quaternion, 'YXZ').x;
    this.skirt.rotation.set(-e.x * 0.80, (a(ch.legL) - a(ch.legR)) * 0.10, -e.z * 0.5);
    const f = Math.max(0, -Math.min(a(ch.legL), a(ch.legR))), h = Math.max(0, a(ch.legL), a(ch.legR)), P0 = this.skirt0, A = this.skirtM.geometry.attributes.position;      // the tails open in front of a lifted knee and behind a trailing leg
    for (let i = 0; i < A.count; i++) { const y = P0[i * 3 + 1], z = P0[i * 3 + 2], u = sat(-y / 0.175); A.setZ(i, z * (1 + u * (z > 0 ? 0.55 * f : 0.45 * h))); } A.needsUpdate = true; this.skirtM.geometry.computeVertexNormals();
    this.limbs(); this.points();
  }
  points() {
    if (!this.fingers) return; const G = this.ch.group; G.updateWorldMatrix(true, true); const up = new V().setFromMatrixPosition(G.matrixWorld).y > 0.04;
    const K = this.fingers.map(q => { const d = new V(0, -1, 0).transformDirection(q.h.matrixWorld); return up || this.noPoint[q.k] ? 0 : sat((Math.acos(Math.max(-1, Math.min(1, -d.y))) * 180 / Math.PI - 50) / 15); });
    if (K[0] > 0 && K[1] > 0) K[K[0] >= K[1] ? 1 : 0] = 0;          // one finger at a time: two pointing hands read as finger guns
    for (const q of this.fingers) { const d = new V(0, -1, 0).transformDirection(q.h.matrixWorld), k = K[q.k === 'L' ? 0 : 1];
      if (k > 0) { const th = new V(0, 0, 1).transformDirection(q.h.matrixWorld), want = new V(0, 1, 0).addScaledVector(d, -d.y).normalize(), side = new V().crossVectors(d, th);          // roll the hand round the finger so the thumb is on top: a pointing hand, not an open palm
        q.h.rotateY(-Math.atan2(want.dot(side), want.dot(th)) * k * (q.k === 'L' ? 1 : 1)); q.h.updateWorldMatrix(true, true); }
      const sy = 1 - 0.32 * k; q.h.scale.y = q.s0 * sy; q.f.visible = k > 0.02; q.f.scale.set(1, (1 / sy) * (0.3 + 0.7 * k), 1); q.f.position.set(0, (-0.070 * sy - 0.027 * k) / sy, 0.012); }
    G.updateWorldMatrix(true, true);
  }
  // the room as the lens sees it: drawn at half size with him hidden, before the frame itself
  drawBehind() { const s = this.s, r = s.renderer, G = this.ch.group, v = G.visible, old = r.getRenderTarget();
    if (s.speed?.lens) { const rect = lensRect(this, s.camera); if (rect !== undefined) { if (rect) { shadowsOnce(s); G.visible = false; scissorRender(r, this.bg, s.scene, s.camera, rect, !!s._shadowsFresh); G.visible = v; } return; } }      // engine/speed.js: only the patch the lens reads
    G.visible = false; r.setRenderTarget(this.bg); r.setClearColor(0, 1); r.clear(); r.render(s.scene, s.camera); r.setRenderTarget(old); G.visible = v; }
  limbs() {
    const G = this.ch.group; G.updateWorldMatrix(true, true); const inv = G.matrixWorld.clone().invert(), at = (o, x = 0, y = 0, z = 0) => o.localToWorld(new V(x, y, z)).applyMatrix4(inv);
    for (const q of this.tubes) { const a = at(q.p, 0, q.leg ? 0 : 0.012, 0), b = at(q.j), c = q.leg ? at(q.e, 0, 0.066, -0.026) : at(q.e, 0, 0.022, 0), side = new V(1, 0, 0).transformDirection(q.j.matrixWorld).transformDirection(inv); q.t.bend(a, b, c, side); }
  }
}

// ---- jam: dark and clear in the middle, bright where it is thin, wet on top
export function jamMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ name: 'jam', color: '#7e0a0e', roughness: 0.20, clearcoat: 1, clearcoatRoughness: 0.10, envMapIntensity: 1.6, emissive: '#5a0310', emissiveIntensity: 0.22 });
  m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float t = 1.0 - saturate(dot(normal, geometryViewDir)); reflectedLight.directDiffuse *= 0.80 + 0.9 * t * t; reflectedLight.indirectDiffuse += vec3(0.040, 0.0010, 0.003) * t; }`); };
  m.customProgramCacheKey = () => 'jam2'; return m;
}

// ---- strawberry jam, second recipe (lift test v3): brighter, clearer, never blood-dark
export function jamMaterial3() {
  const m = new THREE.MeshPhysicalMaterial({ name: 'jam', color: '#b3121f', roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.14, envMapIntensity: 1.2, emissive: '#8c0a18', emissiveIntensity: 0.22 });
  m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float t = 1.0 - saturate(dot(normal, geometryViewDir)); reflectedLight.indirectDiffuse += vec3(0.060, 0.0016, 0.006) * t; }`); };
  m.customProgramCacheKey = () => 'jam3'; return m;
}
// Distance to the outline of a boot sole (shoe units, toes +z, x = toward the little toe), negative inside; the tread grooves are outside too.
function solePrint(x, z) {
  const ell = (cx, cz, rx, rz) => (Math.hypot((x - cx) / rx, (z - cz) / rz) - 1) * Math.min(rx, rz), join = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const front = Math.max(join(ell(0.003, 0.046, 0.043, 0.046), ell(-0.002, 0.084, 0.036, 0.040), 0.020), 0.010 + 0.10 * x - z), heel = Math.max(ell(0, -0.058, 0.033, 0.038), z + 0.034);
  let d = Math.min(front, heel); const bend = z + 2.2 * x * x;
  for (const g of [0.036, 0.062, 0.088]) d = Math.max(d, Math.min(-front - 0.0085, 0.0040 - Math.abs(bend - g)));          // a groove stops short of the edge, so the outline stays closed
  return Math.max(d, Math.min(-heel - 0.0085, 0.0038 - Math.abs(bend + 0.060)));
}
// A FLAT smear instead of a raised blob: one quad lying on the floor with a painted shoe print (thin and see-through where the sole pressed, a little thicker at the
// rim where the jam was squeezed out, dragged a short way to the back, a few seeds) and a normal map from the same thickness.  sx +1 left, -1 right.
// sole: true = a boot print you can name at phone size (pilot 1): a closed forefoot with three tread grooves, a gap under the arch, a heel with one groove; clean edges, no drag streaks.
// tone: 'berry' (look fix 22 Dec): lighter strawberry red with more seeds, so a first glance reads jam, not blood
export function jamPrint(sx, seed, { size = 0.150, sc = 0.46, clean = false, n = 384, wet = false, sole = false, tone = null } = {}) {          // wet: for close views: no scratchy streaks, deeper pools, more and larger seeds, more gloss
  let sd = seed * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, cl = x => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const nz = f => { const g = Array.from({ length: (f + 2) * (f + 2) }, rnd); return (u, v) => { const x = cl(u) * f, y = cl(v) * f, i = Math.min(f, Math.floor(x)), j = Math.min(f, Math.floor(y)), a = ss(0, 1, x - i), b = ss(0, 1, y - j), at = (p, q) => g[q * (f + 2) + p]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const A = nz(9), B = nz(26), C = nz(70), T = new Float32Array(n * n), O = new Float32Array(n * n), k = sc * 1.06;
  const E = [[sx * 0.003, 0.040, 0.040, 0.048], [-sx * 0.002, 0.080, 0.033, 0.040], [sx * 0.007, 0.004, 0.024, 0.026], [0, -0.062, 0.030, 0.031]];       // ball, toe, waist, heel: x, forward, half sizes (shoe units)
  const drips = Array.from({ length: sole ? (clean ? 1 : 3) : clean ? 3 : 7 }, () => { const a = rnd() * 6.283, h = rnd() < 0.35; return [Math.cos(a) * (h ? 0.038 : 0.050), (h ? -0.062 : 0.050) + Math.sin(a) * (h ? 0.040 : 0.066), 0.0035 + rnd() * 0.0050]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, X = (u - 0.5) * size / k, Z = (v - 0.5) * size / k; let d = 9; const w = (A(u, v) - 0.5) * 0.016 + (B(u, v) - 0.5) * 0.008;
    for (const [cx, cz, rx, rz] of E) { const q = Math.hypot((X - cx) / rx, (Z - cz) / rz), e = (q - 1) * Math.min(rx, rz) + w * (clean ? 0.45 : 1); const h = Math.max(0, 0.012 - Math.abs(d - e)) / 0.012; d = Math.min(d, e) - h * h * 0.003; }
    if (sole) d = solePrint(X * sx, Z) + w * (clean ? 0.10 : 0.22);
    const drag = clean || sole ? 9 : (() => { const q = Math.hypot((X - E[0][0]) / 0.034, (Z - 0.004) / 0.060) - 1; return q * 0.03 + 0.012 + (C(u, v * 0.16) - 0.42) * 0.075; })();            // streaks behind the ball of the foot
    let o = ss(0.0014, -0.0014, d), t = o * (0.42 + 0.46 * Math.exp(-(((d + 0.0045) / 0.0034) ** 2)) + (B(u, v) - 0.5) * (wet ? 0.50 : 0.34) + (wet ? (A(v, u) - 0.5) * 0.55 : (C(u * 0.5, v) - 0.5) * 0.30 + 0.05 * Math.sin((Z + X * 0.22 * sx) * 520) * ss(-0.004, -0.014, d)));
    const o2 = ss(0.0030, -0.0040, drag) * 0.72; if (o2 > o) { t = Math.max(t, 0.18 * o2); o = o2; }
    for (const [cx, cz, r] of drips) { const e = Math.hypot(X - cx, Z - cz) - r + w * 0.2, q = ss(0.0010, -0.0010, e); if (q > 0) { o = Math.max(o, q); t = Math.max(t, q * 0.7 * Math.sqrt(cl(-e / r))); } }
    T[y * n + x] = cl(t); O[y * n + x] = o;
  }
  const seeds = Array.from({ length: tone === 'berry' ? (clean ? 10 : 9) : wet ? 14 : clean ? 6 : 3 + Math.floor(rnd() * 3) }, () => { for (let i = 0; i < 60; i++) { const x = Math.floor((0.15 + 0.7 * rnd()) * n), y = Math.floor((0.08 + 0.84 * rnd()) * n); if (O[y * n + x] > 0.98) return [x, y, rnd() * 3.14]; } return null; }).filter(Boolean);
  const col = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4), thin = tone === 'berry' ? [240, 78, 92] : [226, 44, 62], fat = tone === 'berry' ? [204, 30, 52] : [158, 10, 26];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, j = i * 4, t = ss(0.12, 0.72, T[i]); for (let c = 0; c < 3; c++) col[j + c] = thin[c] + (fat[c] - thin[c]) * t; col[j + 3] = 255 * O[i] * (0.80 + 0.20 * t);
    const at = (a, b) => T[Math.min(n - 1, Math.max(0, b)) * n + Math.min(n - 1, Math.max(0, a))], gx = (at(x + 2, y) - at(x - 2, y)) * 1.5, gy = (at(x, y + 2) - at(x, y - 2)) * 1.5, l = Math.hypot(gx, gy, 1); nor[j] = 127.5 - 127.5 * gx / l; nor[j + 1] = 127.5 - 127.5 * gy / l; nor[j + 2] = 127.5 + 127.5 / l; nor[j + 3] = 255; }
  const S = n / size / 384 * (wet ? 0.29 : 0.42); for (const [cx, cy, a] of seeds) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const X = (x * Math.cos(a) + y * Math.sin(a)) / (5.6 * S * 0.75 + 1e-6), Y = (-x * Math.sin(a) + y * Math.cos(a)) / (3.4 * S * 0.75 + 1e-6), e = Math.hypot(X, Y), px = cx + x, py = cy + y; if (e > 1 || px < 0 || py < 0 || px >= n || py >= n) continue; const j = (py * n + px) * 4, h = 1 - e * 0.25; col[j] = 224 * h; col[j + 1] = 188 * h; col[j + 2] = 104 * h; }
  const tx = (d, srgb) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const g = new THREE.PlaneGeometry(size, size); { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < 4; i++) { const X = p.getX(i), Y = p.getY(i); uv.setXY(i, X / size + 0.5, 0.5 - Y / size); } g.rotateX(-Math.PI / 2); }          // lies flat; texture v runs along the shoe (+z = toes)
  const m = new THREE.MeshPhysicalMaterial({ name: 'jam', map: tx(col, true), normalMap: tx(nor), normalScale: new THREE.Vector2(0.55, -0.55), roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.0, emissive: '#ffffff', emissiveIntensity: 0.10, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.emissiveMap = m.map;
  if (wet) { m.roughness = 0.14; m.clearcoat = 1; m.clearcoatRoughness = 0.06; m.normalScale.set(1.5, -1.5); m.envMapIntensity = 1.6; }
  const o = new THREE.Mesh(g, m); o.name = 'JamPrint'; o.castShadow = false; o.receiveShadow = true; o.renderOrder = -1; return o;
}

// ---- a jam jar you can see: pale greenish glass, nearly clear in the middle and milky at its edges, with one tall window reflection.  The jar stands on its own y axis.
export function jarGlass() {
  const m = new THREE.MeshStandardMaterial({ name: 'jarglass2', color: '#cfe0d6', roughness: 0.15, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.8 });
  m.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ = (modelMatrix * vec4(position, 1.0)).xyz - modelMatrix[3].xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vJ;').replace('#include <opaque_fragment>', `{ float f = 1.0 - abs(dot(normalize(normal), geometryViewDir)); float e = smoothstep(0.30, 0.95, f); diffuseColor.a = 0.10 + 0.72 * e; outgoingLight = mix(outgoingLight, outgoingLight * 0.55 + vec3(0.20, 0.27, 0.24), e);
        vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); float s = dot(normalize(vec3(vJ.x, 0.0, vJ.z)), r); float w = smoothstep(-0.74, -0.68, s) * smoothstep(-0.44, -0.50, s) * smoothstep(0.30, 0.05, f * 0.0) * (gl_FrontFacing ? 1.0 : 0.0); diffuseColor.a = max(diffuseColor.a, 0.42 * w); outgoingLight += vec3(0.40, 0.39, 0.34) * w; }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'jarglass2'; return m;
}

// ---- a floor somebody has just mopped: a blurred mirror picture of the scene, stronger at flat angles, broken by dried strokes; fine tile joints
export class ShinyFloor {
  constructor(s, mesh, { scale = 0.5, y = 0, strength = 0.55 } = {}) {
    this.s = s; this.mesh = mesh; this.y = y; const sz = s.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt = new THREE.WebGLRenderTarget(Math.round(sz.x * scale), Math.round(sz.y * scale), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.cam = new THREE.PerspectiveCamera(); this.M = new THREE.Matrix4(); this.hide = [mesh];
    const m = mesh.material; m.roughness = 0.42; m.metalness = 0; m.envMapIntensity = 0.5; const U = { tMir: { value: this.rt.texture }, uMir: { value: this.M }, uK: { value: strength }, uPx: { value: new THREE.Vector2(1 / this.rt.width, 1 / this.rt.height) } };
    m.onBeforeCompile = q => { Object.assign(q.uniforms, U);
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMir; varying vec4 vMir; varying vec3 vFl;').replace('#include <project_vertex>', '#include <project_vertex>\n vFl = (modelMatrix * vec4(transformed, 1.0)).xyz; vMir = uMir * vec4(vFl, 1.0);');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tMir; uniform float uK; uniform vec2 uPx; varying vec4 vMir; varying vec3 vFl;
        float flH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float flN(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(flH(i), flH(i + vec2(1, 0)), f.x), mix(flH(i + vec2(0, 1)), flH(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 tp = (vFl.xz + vec2(0.115, 0.19)) / 0.42, tc = abs(fract(tp) - 0.5), fw = fwidth(tp) * 1.2; float jt = max(smoothstep(0.5 - 0.0065 - fw.x, 0.5 - 0.0045, tc.x), smoothstep(0.5 - 0.0065 - fw.y, 0.5 - 0.0045, tc.y));
        diffuseColor.rgb *= (0.965 + 0.07 * flH(floor(tp))) * (1.0 - 0.34 * jt);`)
        .replace('#include <opaque_fragment>', `
        { vec2 uv = vMir.xy / vMir.w; float nv = saturate(dot(normalize(vViewPosition), normal)), F = 0.05 + 0.95 * pow(1.0 - nv, 4.0);
          float wipe = flN(vec2(vFl.x * 3.0 + vFl.z * 5.0, vFl.x * 26.0 - vFl.z * 15.0)) * 0.55 + flN(vFl.xz * 7.0) * 0.45; vec3 r = vec3(0.0); float w = 0.0;
          for (int i = 0; i < 10; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + 0.5) / 10.0); vec2 o = vec2(cos(a), sin(a) * 2.2) * d * (3.0 + 5.0 * wipe); r += min(texture2D(tMir, uv + o * uPx, 1.2).rgb, vec3(3.0)); w += 1.0; }
          outgoingLight = mix(outgoingLight, r / w, clamp(F * uK * 2.2, 0.0, 0.62) * (0.72 + 0.4 * wipe) * (1.0 - 0.6 * jt)); }
        #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'mopfloor'; m.needsUpdate = true;
  }
  draw(focusDist) {
    const s = this.s, c = s.camera, r = s.renderer, v = this.cam; s.look2fx?.before(focusDist); c.updateMatrixWorld(true);
    const p = new V().setFromMatrixPosition(c.matrixWorld), f = new V(0, 0, -1).transformDirection(c.matrixWorld), u = new V(0, 1, 0).transformDirection(c.matrixWorld); p.y = 2 * this.y - p.y; f.y *= -1; u.y *= -1;
    v.position.copy(p); v.up.copy(u); v.lookAt(p.clone().add(f)); v.updateMatrixWorld(true); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrixInverse.copy(c.projectionMatrixInverse); v.near = c.near; v.far = c.far;
    this.M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    if (s.speed?.floor) { const rect = floorRect(this, v); if (!rect) return; const vis = this.hide.map(o => o.visible); this.hide.forEach(o => { o.visible = false; });      // engine/speed.js: only the part the visible floor reads
      shadowsOnce(s); const fresh = !!s._shadowsFresh; scissorRender(r, this.rt, s.scene, v, rect, fresh); this.hide.forEach((o, i) => { o.visible = vis[i]; }); if (!fresh && s.speed.reuse && this.hide.every(o => !o.castShadow)) s._shadowsFresh = true; return; }
    const vis = this.hide.map(o => o.visible); this.hide.forEach(o => { o.visible = false; }); const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); r.render(s.scene, v); r.setRenderTarget(old); this.hide.forEach((o, i) => { o.visible = vis[i]; });
  }
}
