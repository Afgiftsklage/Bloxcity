// INSPECTOR SQUINT: the family kitchen as a ready set (pilot 1, 22 Dec 2026).  Room, dressing, jam, lights, shiny floor and the prints, taken over from the lift test
// (episodes/squint_lift, which keeps its own copy because that film is delivered).  An episode writes:
//   export const props = KITCHEN.props, set = KITCHEN.set;
//   setup(s)            { dressKitchen(s, { table: [-0.24, 0.25], put: {...} }); }        // put: { Toast: [x, z, turn, y, size], ... } overrides or adds a place; false hides
//   base(s, c)          { kitchenLight(s); }
//   beforeRender(s, i)  { s.jamPrints ??= new Prints(s, {...}); s.jamPrints.show(frame); kitchenDraw(s, i); }
// RULE OF THE SHOW: only the evidence is red.
import * as THREE from 'three';
import { clayHouse, clayify } from './engine/clay.js';
import { Squint2, ShinyFloor, jamMaterial3, jamPrint } from './squint2.js';
import { sculpt } from './squint-family.js';
import { QUALITY } from './quality.js';
import { rad } from './engine/util.js';
const V = THREE.Vector3, sat = x => Math.min(1, Math.max(0, x)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const KITCHEN = {
  props: [{ name: 'sq', file: 'lib/prop_squint2.glb' }, { name: 'dress', file: 'lib/prop_squint_dressing.glb' }, { name: 'fam', file: 'lib/prop_family.glb' }],
  set: { model: 'lib/set_squint_kitchen.glb', noCast: /^(Wall_|Skirting|KitchenWin_|WinFrame|HallLampShade|Hall(Back|Side)|Floor)/, bounds: { x: [-2.4, 2.4], y: [0.05, 2.6], z: [-2.0, 4.2] } },
};
// things on the table move with it (their places are given for a table that was not moved)
const PLACES = { Stool: [0.90, -0.98, 12], Stool2: [1.18, -0.55, 40], PopBowl: [0.90, -0.98, 0, 0.503], Bucket: [0.80, -1.50, 0], Mop: [0.98, -1.52, 0], CounterLamp: [0.80, -1.86, 0, 0.838, 1.05], Towel: [-0.13, -1.498, 0, 0.77], Boots: [-1.52, -1.86, 25], Mat: [-0.98, -1.52, 0, 0, 1.25], Toast: [0.54, -0.87, 30, 0, 1.35] };
const ON_TABLE = { Pendant: [-0.16, -1.18, 0, 1.52], JamJar: [0.20, -1.02, -20, 0.66, 1.25], Knife: [0.05, -0.98, 28, 0.66, 1.15], Loaf: [-0.22, -1.24, -12, 0.66], LemonBowl: [-0.50, -1.12, 0, 0.66] };

export function kitchenLook() {          // once, at the top of the episode file (before any material exists)
  QUALITY.look2.shadow.taps = 26; Object.assign(QUALITY.look2.night.rim2, { color: '#ffd9a0', intensity: 1.1 }); clayHouse({ v3: true });          // look 2's orange edge light would turn skin red on the shadow side
}
// the family's looks and Squint's face, for any room (the kitchen and the bedroom both call it)
export function dressFamily(s, { looks = {}, squint = {} } = {}) {
  for (const [n, look] of Object.entries(looks)) { const ch = s[n], S = ch.scale, kid = n === 'wren';
    if (kid) ch.group.traverse(m => { if (m.isMesh && /^Tee/.test(m.name)) { const P = m.geometry.attributes.position; m.geometry.computeBoundingBox(); const top = m.geometry.boundingBox.max.y; for (let i = 0; i < P.count; i++) { const k = 1 - 0.30 * sm(0.045, 0.10, top - P.getY(i)) * Math.max(sm(0.030, 0.060, Math.abs(P.getX(i))), sm(0.02, -0.02, P.getZ(i))); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } P.needsUpdate = true; } });          // the shirt stays inside the cardigan when she reaches
    sculpt(ch, { look, clay: { tile: 0.40 / S, dents: (kid ? 0.0068 : 0.0062) / S, prints: 0.00010 / S, colour: 0.13 } }); ch.group.traverse(m => { if (m.isMesh && m.material.name === 'clay_trousers') s.look2fx.seen.add(m.material); }); }          // the look's blue edge light paints a hard patch on a bent thigh
  if (s.squint) { s.sq = new Squint2(s, { lips: true, jaw: true, ...squint }); s.sq.uMilk.value.set(0.66, 0.08, 0.186); }
}
export function dressKitchen(s, { table = [-0.24, 0], put = {}, looks = {}, squint = {} } = {}) {
  { const C = s.THREE.ShaderChunk; C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('i < 8; i++', 'i < 16; i++').replace('(float(i) + 0.5) / 8.0', '(float(i) + 0.5) / 16.0'); }
  const o = s.thing = n => s.lib.sq.getObjectByName(n) ?? s.lib.dress.getObjectByName(n) ?? s.lib.fam.getObjectByName(n);
  const place = s.place = (n, x, z, ry = 0, y = 0, sc = 1) => { const m = o(n); m.position.set(x, y, z); m.rotation.set(0, rad(ry), 0); m.scale.setScalar(sc); return m; };
  // the family
  const CL = { tile: 0.24, dents: 0.0050, prints: 0.00055, colour: 0.15 };
  dressFamily(s, { looks, squint });
  // furniture and small things
  for (const [n, m] of s.props) if (/^Table/.test(n) && m.parent === s.room) { m.position.x += table[0]; m.position.z += table[1]; s.rest.get(m).p.copy(m.position); }
  const dx = table[0] + 0.24, dz = table[1], P = { ...PLACES, ...Object.fromEntries(Object.entries(ON_TABLE).map(([n, a]) => [n, [a[0] + dx, a[1] + dz, ...a.slice(2)]])), ...put }; for (const [n, a] of Object.entries(P)) if (a) place(n, ...a); else o(n).visible = false;
  o('Crumb').visible = false; for (const c of s.lib.fam.children.flatMap(c => c.children.length && !c.isMesh && c.name === 'Scene' ? c.children : [c])) c.visible = false;
  { let i = 0; for (const [n, m] of s.props) if (/^Cab(Door|Panel|Knob)/.test(n)) { const k = +n.at(-1), a = [0.7, -0.9, 0.4, 1.1, -0.6, 0.8][k] ?? 0; m.rotation.z += rad(a) * (/Knob/.test(n) ? 0 : 1); s.rest.get(m).q.copy(m.quaternion); i++; } }
  for (const r of [s.lib.sq, s.lib.dress, s.lib.fam, s.room]) clayify(r, { all: CL });
  const jam = s.jam = jamMaterial3(); s.look2fx.seen.add(jam); for (const r of [s.lib.sq, s.lib.dress, s.squint?.group].filter(Boolean)) r.traverse(m => { if (m.isMesh && m.material.name === 'jam') m.material = jam; });
  { const g = o('JarGlass').material; Object.assign(g, { transparent: true, opacity: 0.08, depthWrite: false, roughness: 0.12 }); g.color.set('#8fa39c'); o('JarGlass').castShadow = false; }
  for (const n of ['LampBulb', 'LampShade', 'LampInner', 'LampTrim', 'LampCord', 'CLampShade']) o(n).castShadow = false;
  o('LampInner').material.emissiveIntensity = 1.5; o('CLampShade').material.emissiveIntensity = 1.05; s.obj('HallLampShade').material.emissiveIntensity = 1.15; o('PrintL').visible = o('PrintR').visible = false;
  const sky = s.mats.nightsky; sky.emissive.set('#fff'); sky.emissiveMap = duskSky(); sky.emissiveIntensity = 0.85; sky.needsUpdate = true;
  { const w = s.obj('KitchenWin_Sky'), P = w.geometry.attributes.position, uv = w.geometry.attributes.uv; w.geometry.computeBoundingBox(); const b = w.geometry.boundingBox; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - b.min.x) / (b.max.x - b.min.x), (P.getY(i) - b.min.y) / (b.max.y - b.min.y)); }
  // lights: warm key from the left front, the pendant over the table and the counter lamp (both in the picture), dusk through the window, the hall lamp
  const add = (l, p, t) => { l.position.set(...p); s.scene.add(l); if (l.target && t) { l.target.position.set(...t); s.scene.add(l.target); } return l; };
  s.pend = add(new THREE.SpotLight('#ffcb84', 1, 0, 1.05, 0.7, 2), [-0.16 + dx, 1.57, -1.18 + dz], [-0.10 + dx, 0, -0.95 + dz]); s.pend.castShadow = true; s.pend.shadow.mapSize.set(1024, 1024); s.pend.shadow.bias = -0.0012; s.pend.shadow.normalBias = 0.003; s.pend.shadow.camera.near = 0.5; s.pend.shadow.camera.far = 9; s.pend.shadow.radius = -0.03;
  s.cl = add(new THREE.PointLight('#ffc67a', 1, 2.2, 2), [0.80, 1.16, -1.78]); s.hallL = add(new THREE.PointLight('#ffca86', 1, 3.0, 2), [-0.92, 0.72, -3.15]); s.fillL = add(new THREE.PointLight('#8fc3cf', 1, 5, 2), [1.7, 1.1, 1.6]);
  s.key.shadow.mapSize.set(2048, 2048); s.key.shadow.radius = -0.020; s.floor = new ShinyFloor(s, s.obj('Floor')); s.look2 = { hero: 0.75, behind: 1.0 };
  s.gtao.updateGtaoMaterial({ radius: 0.16, thickness: 0.35, scale: 1.15, samples: 20 }); s.gtao.updatePdMaterial({ radius: 11, samples: 16, rings: 2 }); s.gtao.blendIntensity = 0.9;
}
export function kitchenLight(s, { at = [0.08, 0.50, -0.20], from = [-2.03, 1.95, 2.15], key = 58, angle = 0.42, hall = 0.35, hemi = 0.16 } = {}) {          // at = the middle of the action; the key keeps its direction and follows it
  s.renderer.toneMappingExposure = 1.0; s.scene.environmentIntensity = 0.10; s.practical.intensity = 0; s.ceiling.intensity = 0; s.scene.background.set('#0d1a24');
  s.hemi.intensity = hemi; s.hemi.color.set('#6a9dbd'); s.hemi.groundColor.set('#3a3830');
  s.key.color.set('#fff0dc'); s.key.intensity = key; s.key.angle = angle; s.key.penumbra = 1; s.key.position.set(at[0] + from[0], at[1] + from[1], at[2] + from[2]); s.key.target.position.set(...at);
  s.rim.color.set('#6fb2d6'); s.rim.intensity = 0.6; s.pend.intensity = 9; s.cl.intensity = 0.55; s.hallL.intensity = hall; s.fillL.intensity = 0.8;
}
// after the camera is set, before the frame is drawn: the room inside his glass, the mirror floor, the grade.  draft = without the two extra pictures
export function kitchenDraw(s, info, { draft = false } = {}) {
  s.look2fx.before(info.focusDist); for (const g of s.look2fx.gobos.values()) g.traverse(o => { if (/Gobo/.test(o.name) && o.isMesh) o.material.colorWrite = o.material.depthWrite = false; });
  s.sq?.drawBehind(); if (!draft) s.floor.draw(info.focusDist); const g = s.grade.uniforms; g.contrast.value = 0.42; g.saturation.value = 1.04;
}

// ---- every print is found from the soles themselves: the whole film is posed once (nothing is drawn) and each frame where a shoe that was in the air is down again gets a print there.
// before = prints he made before the film starts, read from his walk at time 0;   drop(p) = false leaves one out;   pair(p) = true: a clean, stamped one;   scale = size against the shoe
export class Prints {
  constructor(s, { size = 0.185, sc = 0.56, pair = () => false, keep = () => true, until = () => 1e9, tone = null } = {}) {
    this.s = s; const mk = (sx, seed, o) => { const m = jamPrint(sx, seed, { size, sc, sole: true, n: 512, tone, ...o }); s.look2fx.seen.add(m.material); return m; };
    const art = { L: [1, 2, 3].map(i => mk(1, i)), R: [4, 5, 6].map(i => mk(-1, i)), pair: { L: mk(1, 11, { clean: true }), R: mk(-1, 12, { clean: true }) } };
    this.list = [...this.before(), ...this.find()].filter(keep).map((p, i) => { const m = (pair(p) ? art.pair[p.k] : art[p.k][Math.floor(i / 2) % 3]).clone(); m.position.set(p.x, 0.0006 + (i % 40) * 0.00005, p.z); m.rotation.y = p.yaw; m.renderOrder = -120 + i; s.scene.add(m); s.floor.hide.push(m); return { ...p, m, end: until(p) }; });
  }
  show(f) { for (const p of this.list) p.m.visible = f >= p.f && f < p.end; }
  before() { const W = this.s.tracks.walkOf('squint', 0.02), out = []; if (!W) return out; const d = W.dAt(0.02), r = 0.058 * this.s.squint.scale; for (let j = 1; j <= W.N && W.s * (j - 0.5) <= d; j++) { const [x, z, h] = W.pathAt(W.s * j), m = j % 2 ? 1 : -1; out.push({ f: 0, k: m > 0 ? 'L' : 'R', x: x + Math.cos(h) * r * m, z: z - Math.sin(h) * r * m, yaw: h }); } return out; }
  find() {
    const s = this.s, q = s.squint, out = [], st = { L: [], R: [] }, SM = { L: q.group.getObjectByName('LeftSole'), R: q.group.getObjectByName('RightSole') }, tv = new V(), N = { L: q.shoeL, R: q.shoeR };
    const soleY = k => { const o = SM[k], P = o.geometry.attributes.position; let lo = 9; for (let i = 0; i < P.count; i += 7) lo = Math.min(lo, tv.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); return lo; };
    s.scanning = true;          // an episode may leave everybody but Squint out while this is on (much faster)
    for (let f = 0; f < BT.frames; f++) { BT.pose(f); q.group.updateWorldMatrix(true, true); for (const k of ['L', 'R']) { const o = N[k], p = o.getWorldPosition(new V()), z = new V(0, 0, 1).transformDirection(o.matrixWorld); st[k].push({ x: p.x, z: p.z, yaw: Math.atan2(z.x, z.z), sole: soleY(k) }); } }
    s.scanning = false;
    for (const k of ['L', 'R']) { const a = st[k]; let up = false; for (let f = 0; f < a.length; f++) { const h = a[f].sole; if (h > 0.012) up = true; else if (up && h < 0.0075) { up = false; const g = a[f + 1]?.sole < 0.0075 ? f + 1 : f; out.push({ f, k, x: a[g].x, z: a[g].z, yaw: a[g].yaw }); } } }
    this.feet = st; return out.sort((a, b) => a.f - b.f);
  }
}
// dusk outside: blue falling to a pale band behind rooftops
export function duskSky() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 420);
  for (const [p, q] of [[0, '#16324f'], [0.40, '#2a5877'], [0.70, '#5c8fa3'], [0.88, '#a9bfb0'], [1, '#c9c8a2']]) k.addColorStop(p, q); g.fillStyle = k; g.fillRect(0, 0, 512, 420);
  g.filter = 'blur(3px)'; g.fillStyle = '#1b3644'; g.beginPath(); for (const [x, y] of [[-10, 430], [-10, 330], [70, 280], [150, 335], [190, 335], [190, 372], [300, 372], [300, 340], [385, 292], [470, 345], [530, 345], [530, 430]]) g.lineTo(x, y); g.fill();
  g.fillStyle = '#ffdf9a'; g.fillRect(66, 332, 13, 17); g.fillRect(398, 338, 13, 17); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
