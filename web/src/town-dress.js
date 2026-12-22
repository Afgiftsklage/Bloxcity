// THE TOWN'S LIFE: props, string lights, background townspeople, cars, birds.  Built at load time by town-look.js, drawn as instanced meshes.
//
// Nobody has to stage any of it.  Before each shot the renderer hands over the camera and the characters a few times along the shot
// (samples), and whatever would touch an actor, a story prop or the camera, or stand between the lens and a face, is left out of that whole
// shot (never mid-shot, so nothing pops).  Background people stop when the episode freezes the town (life.townAmbient with a fixed time).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Character } from './engine/rig.js';
import { Face } from './engine/face.js';
import * as life from './town-life.js';
import { TOWN_CAST } from './town-cast.js';
import { hash, lerp, clamp, rad } from './engine/util.js';

const V3 = THREE.Vector3, PI = Math.PI;
// ------------------------------------------------------------------------------------------------ little merged models with vertex colours
class Kit {
  constructor() { this.g = []; }
  add(geo, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], glow = 0, mask = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(color), C = new Float32Array(n * 3), A = new Float32Array(n * 2);
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(...scale)));
    for (let i = 0; i < n; i++) { C.set([c.r, c.g, c.b], i * 3); A[i * 2] = glow; A[i * 2 + 1] = mask; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aX', new THREE.BufferAttribute(A, 2)); this.g.push(g); return this;
  }
  box(w, h, d, color, pos, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, { pos, ...o }); }
  cyl(r, r2, h, color, pos, o = {}) { return this.add(new THREE.CylinderGeometry(r, r2, h, o.seg ?? 12), color, { pos, ...o }); }
  ball(r, color, pos, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.det ?? 2), color, { pos, ...o }); }
  geo() { let n = 0; for (const g of this.g) n += g.attributes.position.count; const out = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['aX', 2]]) { const a = new Float32Array(n * s); let i = 0; for (const g of this.g) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
    this.g = []; return out; }
}
// a GLB (or one of its named parts) as one vertex-coloured geometry; mask(name) -> 1 = body tint, 2 = darker tint
function bake(kit, src, inv, mask = () => 0, glow = () => 0) {
  src.updateMatrixWorld(true);
  src.traverse(o => { if (!o.isMesh || o.name === 'FaceDecal') return; const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, o.geometry.attributes[k].clone()); if (o.geometry.index) g.setIndex(o.geometry.index);
    const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); kit.add(n, o.material.color, { mask: mask(o.material.name), glow: glow(o.material.name) }); });
  return kit;
}
const WOOD = '#a9713f', DARK = '#3a2c22', IRON = '#2b3b48', CREAM = '#f0e4c8', LEAF = '#4f9d49', TERRA = '#c06a45';
const FLOWERS = ['#f2545b', '#f7c948', '#f78fb3', '#ffffff', '#b07cf2'];
const flowersOn = (k, x, y, z, r, n, s) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + s, q = r * Math.sqrt((i + 0.5) / n); k.ball(0.055, FLOWERS[(i + s) % 5], [x + q * Math.cos(a), y + 0.03 * Math.sin(i * 5), z + q * Math.sin(a)], { det: 1 }); } };

const MODELS = {   // name: [radius on the ground, height, build(kit)]
  topiary: [0.32, 1.35, k => { k.cyl(0.24, 0.18, 0.36, TERRA, [0, 0.18, 0]).cyl(0.26, 0.26, 0.05, '#a9573a', [0, 0.36, 0]).cyl(0.03, 0.03, 0.4, '#7a5232', [0, 0.55, 0]).ball(0.27, LEAF, [0, 0.86, 0]).ball(0.18, '#5fb352', [0, 1.18, 0]); }],
  flowerpot: [0.24, 0.6, k => { k.cyl(0.2, 0.14, 0.26, '#4f7f9b', [0, 0.13, 0]).ball(0.2, LEAF, [0, 0.33, 0], { scale: [1, 0.7, 1] }); flowersOn(k, 0, 0.47, 0, 0.17, 9, 1); }],
  barrel: [0.3, 0.75, k => { k.cyl(0.24, 0.24, 0.72, '#9a6236', [0, 0.36, 0], { seg: 14 }).cyl(0.27, 0.27, 0.3, '#a86d3c', [0, 0.36, 0], { seg: 14 }); for (const y of [0.13, 0.58]) k.cyl(0.262, 0.262, 0.045, IRON, [0, y, 0], { seg: 14 }); for (let i = 0; i < 7; i++) k.ball(0.075, i % 3 ? '#d8402f' : '#e9b63a', [0.13 * Math.cos(i * 0.9), 0.75, 0.13 * Math.sin(i * 0.9)], { det: 1 }); }],
  crates: [0.5, 0.85, k => { const C = (x, y, z, r, c) => { k.box(0.5, 0.05, 0.38, DARK, [x, y + 0.03, z], { rot: [0, r, 0] }); for (const [h, col] of [[0.09, WOOD], [0.2, '#b57d49'], [0.31, WOOD]]) k.box(0.52, 0.085, 0.4, col, [x, y + h, z], { rot: [0, r, 0] }); for (let i = 0; i < 8; i++) k.ball(0.075, c, [x - 0.17 + (i % 4) * 0.115, y + 0.38, z - 0.07 + (i > 3 ? 0.14 : 0)], { det: 1 }); };
    C(-0.22, 0, 0, 0.1, '#e07b2e'); C(0.33, 0, 0.04, -0.2, '#7cb342'); C(-0.05, 0.36, 0, 0.3, '#d8402f'); }],
  aframe: [0.34, 0.85, k => { for (const s of [-1, 1]) { k.box(0.5, 0.8, 0.03, WOOD, [0, 0.4, s * 0.13], { rot: [s * -0.22, 0, 0] }); k.box(0.41, 0.6, 0.035, '#2c3a34', [0, 0.43, s * 0.137], { rot: [s * -0.22, 0, 0] }); for (let i = 0; i < 4; i++) k.box([0.3, 0.2, 0.26, 0.15][i], 0.028, 0.04, ['#f7e9b0', '#ffffff', '#f5a8b8', '#ffffff'][i], [0, 0.6 - i * 0.1, s * (0.107 + i * 0.022)], { rot: [s * -0.22, 0, 0] }); } }],
  cafe: [1.0, 2.35, k => { k.cyl(0.36, 0.36, 0.035, CREAM, [0, 0.72, 0], { seg: 18 }).cyl(0.03, 0.03, 0.7, IRON, [0, 0.36, 0]).cyl(0.2, 0.22, 0.03, IRON, [0, 0.02, 0]).cyl(0.022, 0.022, 1.6, '#d9c7a0', [0, 1.5, 0]);
    for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(1.0, 0.42, 1, 1, true, i / 8 * PI * 2, PI / 4); k.add(g, i % 2 ? '#fbf1dc' : '#d9534f', { pos: [0, 2.2, 0] }); const g2 = new THREE.CylinderGeometry(1.0, 1.02, 0.12, 1, 1, true, i / 8 * PI * 2, PI / 4); k.add(g2, i % 2 ? '#d9534f' : '#fbf1dc', { pos: [0, 1.94, 0] }); }
    for (const s of [-1, 1]) { k.box(0.36, 0.04, 0.36, '#3f8f86', [s * 0.62, 0.45, 0]).box(0.04, 0.42, 0.36, '#3f8f86', [s * 0.79, 0.68, 0]); for (const a of [-0.14, 0.14]) for (const b of [-0.14, 0.14]) k.box(0.03, 0.45, 0.03, IRON, [s * 0.62 + a, 0.22, b]); }
    k.cyl(0.045, 0.035, 0.08, '#ffffff', [0.14, 0.78, 0.08]).cyl(0.045, 0.035, 0.08, '#f2b134', [-0.13, 0.78, -0.06]).cyl(0.05, 0.05, 0.1, '#ffb75a', [0, 0.79, 0], { glow: 0.5, seg: 8 }); }],
  newsbox: [0.28, 1.05, k => { k.box(0.42, 0.62, 0.36, '#2f6fb0', [0, 0.7, 0]).box(0.34, 0.26, 0.02, '#f4efe2', [0, 0.8, 0.185]).box(0.28, 0.03, 0.025, DARK, [0, 0.87, 0.19]).box(0.42, 0.07, 0.37, '#24588e', [0, 1.03, 0]); for (const x of [-0.15, 0.15]) k.box(0.05, 0.4, 0.3, IRON, [x, 0.2, 0]); }],
  bush: [0.55, 0.8, k => { k.ball(0.42, LEAF, [0, 0.34, 0], { scale: [1.1, 0.85, 1] }).ball(0.32, '#5fb352', [0.34, 0.28, 0.1]).ball(0.3, '#3f8f4f', [-0.34, 0.26, 0.05]); flowersOn(k, 0, 0.68, 0.05, 0.34, 9, 2); }],
  tuft: [0.12, 0.22, k => { for (let i = 0; i < 7; i++) { const a = i * 0.9, l = 0.13 + 0.07 * hash(i); k.add(new THREE.ConeGeometry(0.016, l, 3), i % 2 ? '#5fa944' : '#86c457', { pos: [0.05 * Math.cos(a), l / 2, 0.05 * Math.sin(a)], rot: [0.35 * Math.sin(a), 0, -0.35 * Math.cos(a)] }); } }],
  daisies: [0.16, 0.2, k => { for (let i = 0; i < 6; i++) { const a = i * 1.1, x = 0.1 * Math.cos(a), z = 0.1 * Math.sin(a), h = 0.1 + 0.06 * hash(i + 3); k.box(0.008, h, 0.008, '#4f9d49', [x, h / 2, z]).cyl(0.032, 0.032, 0.012, i % 2 ? '#ffffff' : '#f7b0c8', [x, h, z], { seg: 7 }).ball(0.013, '#f7c948', [x, h + 0.008, z], { det: 0 }); } }],
  leaves: [0.3, 0.02, k => { for (let i = 0; i < 9; i++) k.box(0.055, 0.004, 0.035, ['#c9772f', '#dba23c', '#a9552c', '#86a83e'][i % 4], [0.36 * (hash(i) - 0.5) * 2, 0.006 + 0.004 * hash(i + 9), 0.36 * (hash(i + 5) - 0.5) * 2], { rot: [0.25 * (hash(i + 2) - 0.5), i * 1.9, 0.2] }); }],
  pebbles: [0.2, 0.05, k => { for (let i = 0; i < 6; i++) k.ball(0.018 + 0.02 * hash(i + 1), ['#9a948a', '#b8b0a2', '#7d786f'][i % 3], [0.3 * (hash(i + 7) - 0.5) * 2, 0.012, 0.3 * (hash(i + 15) - 0.5) * 2], { det: 1, scale: [1.2, 0.7, 1] }); }],
  manhole: [0.42, 0.02, k => { k.cyl(0.36, 0.36, 0.014, '#33363c', [0, 0.008, 0], { seg: 24 }).cyl(0.31, 0.31, 0.02, '#4b4f57', [0, 0.009, 0], { seg: 24 }); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (Math.hypot(i, j) < 2.6) k.box(0.06, 0.008, 0.06, '#33363c', [i * 0.1, 0.021, j * 0.1]); }],
  grate: [0.3, 0.02, k => { k.box(0.6, 0.012, 0.3, '#2a2c31', [0, 0.008, 0]); for (let i = 0; i < 7; i++) k.box(0.03, 0.02, 0.28, '#5d626b', [-0.25 + i * 0.083, 0.011, 0]); }],
  rug: [0.4, 0.02, k => { k.box(0.8, 0.02, 0.46, '#8a4b38', [0, 0.012, 0]).box(0.68, 0.022, 0.34, '#c98a53', [0, 0.013, 0]); }],
};
const HIGH = {     // things on walls and posts: name: build(kit); origin at the fixing point, +z = away from the wall
  lantern: k => { k.box(0.1, 0.2, 0.03, IRON, [0, 0, 0.015]).box(0.03, 0.03, 0.16, IRON, [0, 0.07, 0.09]).box(0.15, 0.2, 0.15, '#ffc46b', [0, -0.06, 0.17], { glow: 1 }).add(new THREE.ConeGeometry(0.14, 0.09, 4), IRON, { pos: [0, 0.085, 0.17], rot: [0, PI / 4, 0] }).box(0.17, 0.025, 0.17, IRON, [0, -0.17, 0.17]); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.018, 0.2, 0.018, IRON, [x * 0.075, -0.06, 0.17 + z * 0.075]); },
  basket: k => { for (const s of [-1, 1]) { k.box(0.42, 0.03, 0.03, IRON, [s * 0.24, 0.3, 0]).ball(0.19, '#5a4030', [s * 0.42, 0.0, 0], { scale: [1, 0.7, 1] }).ball(0.21, LEAF, [s * 0.42, 0.09, 0], { scale: [1.1, 0.62, 1.1] }).box(0.012, 0.28, 0.012, IRON, [s * 0.42, 0.18, 0]); flowersOn(k, s * 0.42, 0.18, 0, 0.2, 10, s + 2); for (let i = 0; i < 5; i++) k.ball(0.045, i % 2 ? '#f78fb3' : LEAF, [s * 0.42 + 0.17 * Math.cos(i * 1.26), -0.1 - 0.05 * (i % 3), 0.17 * Math.sin(i * 1.26)], { det: 1 }); } },
  banner: k => { k.box(0.62, 0.03, 0.03, IRON, [0.3, 0.5, 0]).box(0.5, 0.95, 0.015, '#a23b52', [0.34, 0, 0], { mask: 1 }).add(new THREE.ConeGeometry(0.25 * 1.414, 0.2, 4), '#a23b52', { pos: [0.34, -0.57, 0], rot: [PI, PI / 4, 0], scale: [1, 1, 0.03], mask: 1 }).box(0.5, 0.05, 0.02, '#f2cf7a', [0.34, 0.4, 0]).cyl(0.13, 0.13, 0.022, '#f2cf7a', [0.34, 0.05, 0], { rot: [PI / 2, 0, 0], seg: 16 }).cyl(0.085, 0.085, 0.026, '#a23b52', [0.34, 0.05, 0], { rot: [PI / 2, 0, 0], seg: 16, mask: 1 }); },
  bladesign: k => { k.box(0.04, 0.04, 0.85, IRON, [0, 0.36, 0.42]).box(0.07, 0.5, 0.62, '#2f4858', [0, 0.0, 0.5], { mask: 1 }).box(0.075, 0.42, 0.54, '#f3e6c6', [0, 0, 0.5]).cyl(0.13, 0.13, 0.085, '#d9834b', [0, 0.0, 0.5], { rot: [0, 0, PI / 2], seg: 14, mask: 1 }); for (const z of [0.28, 0.72]) k.box(0.012, 0.12, 0.012, IRON, [0, 0.3, z]); },
  bulb: k => { k.cyl(0.022, 0.022, 0.05, '#2c2c2c', [0, 0.045, 0], { seg: 6 }).ball(0.052, '#ffc66e', [0, 0, 0], { det: 1, glow: 1 }); },
};
const FAR_THINGS = {     // landmarks on the hills
  windmill: k => { k.cyl(1.5, 2.4, 9, '#efe3cb', [0, 4.5, 0], { seg: 8 }).add(new THREE.ConeGeometry(2.0, 2.6, 8), '#b5523c', { pos: [0, 10.2, 0] }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5; k.box(0.9, 6, 0.12, '#f8efdc', [3.3 * Math.sin(a), 8.6 + 3.3 * Math.cos(a), 2.3], { rot: [0, 0, -a] }); } k.ball(0.4, DARK, [0, 8.6, 2.3], { det: 1 }).box(0.9, 1.2, 0.1, '#ffcf80', [0, 4.8, 1.92], { glow: 0.5 }); },
  steeple: k => { k.box(4, 12, 4, '#dccdb0', [0, 6, 0]).add(new THREE.ConeGeometry(3.2, 9, 4), '#4e6e8e', { pos: [0, 16.4, 0], rot: [0, PI / 4, 0] }).box(9, 7, 5, '#e6d8bd', [5.5, 3.5, 0]).add(new THREE.CylinderGeometry(0.01, 3.6, 3, 4), '#4e6e8e', { pos: [5.5, 8.4, 0], rot: [0, PI / 4, 0], scale: [1.8, 1, 1] }); for (const y of [9.5, 5.5]) k.box(1, 2, 4.1, '#ffcf80', [0, y, 0], { glow: 0.5 }); for (const x of [3.5, 6, 8.5]) k.box(0.9, 2.4, 5.1, '#ffcf80', [x, 3.4, 0], { glow: 0.5 }); },
  tower: k => { for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) k.box(0.3, 10, 0.3, '#7b4a33', [x, 5, z]); for (const y of [3, 6.5]) k.box(3.4, 0.2, 3.4, '#7b4a33', [0, y, 0]); k.cyl(2.5, 2.5, 4.2, '#c4553d', [0, 12, 0], { seg: 14 }).add(new THREE.ConeGeometry(2.8, 1.8, 14), '#8f3b2b', { pos: [0, 15, 0] }).cyl(2.54, 2.54, 0.7, '#f3e6c6', [0, 12, 0], { seg: 14 }); },
  balloon: k => { const cols = ['#e0554f', '#fbf1dc', '#3d7ea6', '#fbf1dc']; for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(3, 2, 10, i / 12 * PI * 2, PI / 6), cols[i % 4], { scale: [1, 1.15, 1], pos: [0, 5, 0] }); k.cyl(1.0, 0.7, 1.2, '#e0554f', [0, 1.6, 0]).box(1.1, 0.9, 1.1, '#9a6236', [0, -0.6, 0]); for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) k.box(0.04, 1.4, 0.04, DARK, [x, 0.4, z]); },
};

// ------------------------------------------------------------------------------------------------ a background person: the real cast models, posed by the same town-life moves
const EXTRAS_POOL = ['mum', 'dad', 'boss', 'teen', 'florist', 'jogger', 'grandma', 'builder', 'postie', 'fishmonger', 'kid_afro', 'kid_pigtails', 'kid_cap'];
const JOINTS = ['Torso', 'Head', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg'], FIELD = { Torso: 'torso', Head: 'head', LeftArm: 'armL', RightArm: 'armR', LeftLeg: 'legL', RightLeg: 'legR' };
const TINTS = ['#c8493f', '#e0a030', '#3f7fb0', '#4f9a6a', '#8a62b8', '#d97a9a', '#4a5a78', '#c98a52', '#3f9a98', '#b8b04a'];
// same pose()/at()/leg as a real character, but only the pivots: its meshes are instanced
function makeExtra(id, i, src) {
  const d = TOWN_CAST[id], e = Object.create(Character.prototype), sc = src.pivots.clone(true), g = n => sc.getObjectByName(n);
  Object.assign(e, { name: id, def: d, scale: d.scale, leg: d.leg, height: d.height, headH: 0.25, headR: 0.16, group: new THREE.Group(), held: {}, bend: false, seed: hash(i * 5.71 + 2.3),
    root: g('Root'), torso: g('Torso'), head: g('Head'), armL: g('LeftArm'), armR: g('RightArm'), legL: g('LeftLeg'), legR: g('RightLeg'), rest: new Map() });
  e.group.add(sc); e.group.scale.setScalar(d.scale); sc.traverse(o => e.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }));
  e.breathe = t => { const s = e.seed * 10; e.torso.rotation.z += Math.sin(t * 1.7 + s) * 0.012; e.torso.position.y += Math.sin(t * 2.3 + s) * 0.004; };
  return e.reset();
}
async function loadPeople(ids) {
  const gl = new GLTFLoader(), out = {};
  await Promise.all(ids.map(async id => {
    const src = (await gl.loadAsync(`/models/${TOWN_CAST[id].model}.glb`)).scene; src.updateMatrixWorld(true);
    const joint = {}; for (const j of JOINTS) joint[j] = src.getObjectByName(j);
    const owner = o => { for (let a = o; a; a = a.parent) if (JOINTS.includes(a.name)) return a.name; return 'Torso'; };
    const kits = Object.fromEntries(JOINTS.map(j => [j, new Kit()]));
    src.traverse(o => { if (!o.isMesh) return; const j = owner(o), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, o.geometry.attributes[k].clone()); if (o.geometry.index) g.setIndex(o.geometry.index.clone());
      const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(new THREE.Matrix4().multiplyMatrices(joint[j].matrixWorld.clone().invert(), o.matrixWorld)); const mn = o.material.name; kits[j].add(n, o.material.color, { mask: /_top$/.test(mn) ? 1 : /_pants$/.test(mn) ? 2 : 0 }); });
    // pivots only (no meshes), for posing
    const pivots = src.clone(true), kill = []; pivots.traverse(o => { if (o.isMesh) kill.push(o); }); kill.forEach(o => o.parent.remove(o));
    const face = new Face(TOWN_CAST[id].skin, 0.145, 0.022, 0.16); face.set({ eyes: 'open', mouth: 'smile' });
    out[id] = { pivots, geos: Object.fromEntries(JOINTS.map(j => [j, kits[j].geo()])), face, joint }; }));
  return out;
}

// ------------------------------------------------------------------------------------------------ build
export function dressTown(s, root, U, M, { doors, shops, lamps, opts, patch }) {
  const G = new THREE.Group(); G.name = 'TownLife'; root.add(G);
  const mkMat = (name, side = THREE.FrontSide) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, name, side }); patch(m, U, 'plain', { skin: true }); const uB = { value: M.bulb }, old = m.onBeforeCompile, k = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); sh.uniforms.uBulb = uB; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute vec2 aX; attribute vec3 aTint; varying vec2 vX; varying vec3 vTint;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vX = aX; vTint = aTint;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec2 vX; varying vec3 vTint; uniform float uBulb;').replace('#include <color_fragment>', '#include <color_fragment>\n if (vX.y > 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, vTint.bgr * 0.55, 0.75); else if (vX.y > 0.5) diffuseColor.rgb = vTint;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vX.x * uBulb;'); };
    m.customProgramCacheKey = () => k + '|dress'; return m; };
  const mat = mkMat('town_dress'), two = mkMat('town_dress2', THREE.DoubleSide);
  const sets = [];       // { mesh, items: [{ m, x, z, r, y0, y1, tint }] }
  const instanced = (name, geo, items, { cast = true, material = mat, always = false } = {}) => { if (!items.length) return null;
    const tint = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 3), 3); geo.setAttribute('aTint', tint);
    const me = new THREE.InstancedMesh(geo, material, items.length); me.name = 'TownLife_' + name; me.castShadow = cast; me.receiveShadow = true; me.frustumCulled = true; G.add(me); const S = { name, mesh: me, items, tint, always }; sets.push(S); fill(S, items); return S; };
  const fill = (S, list) => { list.forEach((it, i) => { S.mesh.setMatrixAt(i, it.m); const c = it.tint ?? WHITE; S.tint.setXYZ(i, c.r, c.g, c.b); }); S.mesh.count = list.length; S.mesh.visible = list.length > 0; S.mesh.instanceMatrix.needsUpdate = true; S.tint.needsUpdate = true; if (list.length) { S.mesh.computeBoundingSphere(); S.mesh.computeBoundingBox(); } };
  const WHITE = new THREE.Color('#ffffff'), at = (x, y, z, ry = 0, sc = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(sc, sc, sc));
  const keepOut = opts.clear ?? [], R = i => hash(i * 2.13 + 7.7);

  // ---- things that stand on the ground: along the walls and the kerb, never on the walking line
  const ground = {}; const put = (n, x, z, ry = 0, sc = 1) => { const [r, h] = MODELS[n]; if (keepOut.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r)) return; (ground[n] ??= []).push({ m: at(x, 0.004, z, ry, sc), x, z, r: r * sc, y0: 0, y1: h * sc, soft: h < 0.3 }); };
  // shop fronts
  for (const [x, z, ry] of [[-14.3, -4.75, 0], [-8.2, -4.75, 0.3], [15.2, -4.75, 0], [8.0, -4.75, 0], [33.2, -4.75, 0], [26.2, -4.75, 0], [-7.35, -17.9, 0], [7.35, -12.4, 0]]) put('topiary', x, z, ry);
  for (const [x, z, r] of [[-15.3, -4.6, 0.2], [-7.6, -18.9, 1.5], [15.9, -4.4, -0.3], [34, -4.5, 0.4], [7.25, -17.6, 1.6], [-16.2, 4.5, 3], [22.9 + 2.2, -4.4, 0]]) put('crates', x, z, r);
  for (const [x, z] of [[-15.95, -4.55], [16.6, -4.6], [7.3, -18.5], [-7.4, -11.9], [25.3, -5.0], [3.25, 4.75], [-9.75, 4.85]]) put('barrel', x, z);
  for (const [x, z, r] of [[-12.6, -2.85, 0.4], [9.0, -2.9, -0.3], [28.4, -2.9, 0.2], [-5.6, -13.2, 1.3], [5.7, -10.3, -1.2]]) put('aframe', x, z, r);
  for (const [x, z, r] of [[27.0, -3.6, 0], [29.4, -3.55, 0.5], [31.8, -3.6, 0.2], [16.0 + 0.4, -3.6, 0.3], [-5.6, -9.9, 0.4]]) put('cafe', x, z, r);
  for (const [x, z, r] of [[-15.8, -2.9, 0], [6.4, 2.9, PI], [18.0, 3.0, PI], [-28, -2.9, 0]]) put('newsbox', x, z, r);
  // house fronts: a mat, pots and a bush at every door; bushes along the foot of the walls
  doors.forEach((d, i) => { const ry = Math.atan2(d.nx, d.nz), tx = d.nz, tz = -d.nx; put('rug', d.x + d.nx * 1.15, d.z + d.nz * 1.15, ry); if (R(i) < 0.75) put('flowerpot', d.x + d.nx * 0.42 + tx * 1.0, d.z + d.nz * 0.42 + tz * 1.0, 0, 0.9 + 0.3 * R(i + 9)); if (R(i + 40) < 0.6) put('bush', d.x + d.nx * 0.55 - tx * 2.0, d.z + d.nz * 0.55 - tz * 2.0, ry, 0.75); });
  // ground cover: leaves, pebbles and tufts gather along edges and corners, daisies on the lawns
  for (let i = 0; i < 150; i++) { const x = lerp(-40, 40, R(i + 300)), side = R(i + 500) < 0.5 ? -1 : 1, e = R(i + 700); put(R(i + 800) < 0.55 ? 'leaves' : 'pebbles', x, side * (e < 0.45 ? 2.62 + 0.2 * R(i) : e < 0.85 ? 4.5 + 0.18 * R(i) : 2.2 + 0.2 * R(i)), R(i + 900) * 6); }
  for (let i = 0; i < 70; i++) { const a = R(i + 1000) * 6.28, r = i < 30 ? 2.45 + 0.25 * R(i + 50) : 3 + 6 * R(i + 60); const x = r * Math.cos(a) * 1.0, z = -11.5 + r * Math.sin(a); if (Math.abs(x) < 7.2 && z < -5 && z > -20) put(R(i + 1100) < 0.6 ? 'leaves' : 'pebbles', x, i < 30 ? -10 + r * Math.sin(a) : z, a); }
  const lawns = [[-40, 40, 4.78, 5.15, 170], [-40, 40, -5.15, -4.78, 90], [27, 45.5, 6, 21.5, 230], [-9, 9, 10.6, 16, 60], [-26, -24, -40, -8, 50], [24, 26, -40, -8, 50]];
  let q = 0; for (const [x0, x1, z0, z1, n] of lawns) for (let i = 0; i < n; i++, q++) { const x = lerp(x0, x1, R(q + 2000)), z = lerp(z0, z1, R(q + 3000)); if (x > 27 && z > 5.5 && (Math.hypot(x - 40.5, z - 15.5) < 3.4 || (z > 8.8 && z < 10.8) || Math.abs(x - 36) < 1.7 || Math.hypot(x - 31.2, z - 15.2) < 2.6)) continue; if (Math.abs(Math.abs(x) - 21) < 5 && Math.abs(z) < 8) continue; const d = R(q + 4000) > 0.72; put(d ? 'daisies' : 'tuft', x, z, R(q + 5000) * 6, d ? 0.55 + 0.35 * R(q + 6000) : 0.8 + 0.8 * R(q + 6000)); }
  for (const [x, z] of [[-6, 0.9], [7.4, -0.8], [21, 0.4], [-21, -0.6], [29, 0.7], [-31, 0.8], [21.6, -16], [-20.4, 18]]) put('manhole', x, z);
  for (const [x, z] of [[-18.9, 2.28], [-8.8, -2.28], [1.6, 2.28], [12.2, -2.28], [24.5, 2.28], [-27, -2.28], [34, -2.28]]) put('grate', x, z);
  for (const [n, items] of Object.entries(ground)) { const k = new Kit(); MODELS[n][2](k); instanced(n, k.geo(), items, { cast: !/^(leaves|pebbles|manhole|grate|rug|tuft|daisies)$/.test(n), material: n === 'cafe' ? two : mat }); }

  // ---- on walls and posts
  const high = { lantern: [], basket: [], banner: [], bladesign: [], bulb: [] }, hi = (n, x, y, z, ry, o = {}) => high[n].push({ m: at(x, y, z, ry, o.s ?? 1), x, z, r: o.r ?? 0.3, y0: y - 0.4, y1: y + 0.4, high: true, tint: o.tint });
  doors.forEach((d, i) => { const ry = Math.atan2(d.nx, d.nz), tx = d.nz, tz = -d.nx; for (const k of i % 3 ? [1] : [-1, 1]) { const o = d.w / 2 + 0.3, y = d.h > 2.2 ? 2.5 : 1.95; hi('lantern', d.x + tx * o * k, y, d.z + tz * o * k, ry); } });
  shops.forEach((p, i) => { const ry = Math.atan2(p.nx, p.nz), tx = p.nz, tz = -p.nx; for (const k of [-1, 1]) hi('lantern', p.x + tx * (p.w / 2 + 0.25) * k, 2.25, p.z + tz * (p.w / 2 + 0.25) * k, ry); });
  for (const x of [-14.85, -10.2]) hi('lantern', x, 2.3, -5.18, 0);
  for (const [x, y, z, ry, c] of [[-14.9, 3.35, -5.2, 0, '#2e6b3a'], [14.9, 3.35, -5.2, 0, '#a8516e'], [32.4, 3.35, -5.2, 0, '#2e6f68'], [-7.7, 3.3, -12.4, PI / 2, '#c0392b'], [7.7, 3.3, -18.0, -PI / 2, '#6b4fb0']]) hi('bladesign', x, y, z, ry, { tint: new THREE.Color(c), r: 0.6 });
  lamps.forEach((l, i) => { const ry = Math.abs(l.z) < 4 ? 0 : PI / 2; if (i % 2) hi('basket', l.x, 2.55, l.z, ry, { r: 0.6 }); else hi('banner', l.x, 2.62, l.z, ry + (l.z > 0 ? PI : 0), { tint: new THREE.Color(['#a23b52', '#2f6fa0', '#3f8f6a', '#c98a2e'][(i / 2) % 4]), r: 0.6 }); });
  // string lights: over the square and across Main Street, high enough to stay out of every eye-level shot
  const runs = [];
  const run = (a, b, sag, step = 0.5) => { const L = a.distanceTo(b), n = Math.max(4, Math.round(L / step)), wire = new Kit(), mine = []; let prev = null; for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= sag * 4 * u * (1 - u); if (prev) { const d = p.clone().sub(prev), len = d.length(); wire.add(new THREE.BoxGeometry(0.012, 0.012, len), '#2c2a2a', { pos: p.clone().add(prev).multiplyScalar(0.5).toArray(), rot: new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), d.normalize())).toArray().slice(0, 3) }); } if (i && i < n) { hi('bulb', p.x, p.y - 0.07, p.z, 0, { r: 0.05 }); mine.push(high.bulb.at(-1)); } prev = p; }
    const wm = new THREE.Mesh(wire.geo(), mat); wm.geometry.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(wm.geometry.attributes.position.count * 3), 3)); wm.name = 'TownLifeWire'; wm.castShadow = false; G.add(wm); runs.push({ wm, bulbs: mine }); };
  const v = (x, y, z) => new V3(x, y, z);
  for (const [a, b] of [[[-7.6, 3.9, -12.3], [7.6, 3.9, -12.3]], [[-7.6, 3.9, -18.1], [7.6, 3.9, -18.1]], [[-7.6, 3.9, -12.3], [7.6, 3.9, -18.1]], [[-7.6, 3.9, -18.1], [7.6, 3.9, -12.3]], [[-6.6, 4.0, -6.4], [6.6, 4.0, -6.4]], [[-7.0, 3.95, -7.5], [7.6, 3.9, -12.3]], [[7.0, 3.95, -7.5], [-7.6, 3.9, -12.3]]]) run(v(...a), v(...b), 0.55);
  for (const x of [-34, -27.6, -15.4, -5.8, 5.8, 15.4, 28.2, 35]) run(v(x, 4.35, -5.3), v(x + (R(x + 60) - 0.5) * 3, 4.35, 5.3), 0.6);
  for (const x0 of [28, 36]) run(v(x0, 3.1, 7), v(x0 + 7.5, 3.1, 12.2), 0.5);
  for (const [n, items] of Object.entries(high)) { const k = new Kit(); HIGH[n](k); instanced(n, k.geo(), items, { cast: n !== 'bulb' && n !== 'lantern' }); }

  // ---- landmarks and balloons
  const far = (n, list, cast = false) => { const k = new Kit(); FAR_THINGS[n](k); return instanced(n, k.geo(), list.map(([x, y, z, ry, sc]) => ({ m: at(x, y, z, ry, sc ?? 1), x, z, r: 0, y0: 0, y1: 0, far: true })), { cast, always: true, material: two }); };
  far('windmill', [[-62, 9, -66, 0.6, 1.25], [74, 8, 52, 3.9, 1.2]]); far('steeple', [[46, 3, -64, -0.5, 1.2], [-50, 2, 58, 2.6, 1.1]]); far('tower', [[-14, 1, -62, 0, 1.15], [66, 5, -30, 0, 1.1]]);
  const hot = M.birds && M.fireflies < 0.5 && opts.balloons !== false && M.haze !== '#7d90a0' ? far('balloon', [[-30, 34, -85, 0, 1.2], [38, 44, -110, 1, 1.4], [95, 40, 10, 2, 1.3], [-20, 40, 95, 2, 1.3]]) : null;

  // ---- birds: a loose flock circling, two triangles each
  let flock = null; if (M.birds) { const k = new Kit(), tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c]), 3)); g.computeVertexNormals(); k.add(g, '#6b7482'); }; tri([0, 0, 0.22], [0, 0, -0.2], [0.62, 0.0, -0.1]); tri([0, 0, 0.22], [-0.62, 0.0, -0.1], [0, 0, -0.2]);
    flock = instanced('birds', k.geo(), Array.from({ length: 14 }, () => ({ m: at(0, 30, 0), x: 0, z: 0, r: 0 })), { cast: false, always: true, material: two }); }
  // ---- fireflies (night, dusk): real little glowing beads, so every pass of the renderer draws them correctly
  let flies = null; const nFly = Math.round(70 * M.fireflies); if (nFly) { const k = new Kit(); k.ball(0.017, '#e9ff7a', [0, 0, 0], { det: 0, glow: 1.2 }); flies = instanced('fireflies', k.geo(), Array.from({ length: nFly }, () => ({ m: at(0, 1, 0), x: 0, z: 0, r: 0 })), { cast: false, always: true }); }

  // ---- moving things: people and cars.  pos(t) gives [x, z] for the clearing test; pose(t) places them
  const movers = [], st = { key: null };
  const crowdOn = opts.crowd !== false, trafficOn = opts.traffic !== false; let people = null;
  const ready = (async () => {
    const gl = new GLTFLoader(), jobs = [];
    // cars: parked along the kerb, two passing by now and then
    if (trafficOn) jobs.push(gl.loadAsync('/models/lib/prop_town_vehicles.glb').then(g => { const src = g.scene; src.updateMatrixWorld(true);
      for (const [n, r, parked, moving] of [['Car', 1.35, [[-12.6, 1.62, 90, 2], [-30.5, -1.62, 270, 6], [27.6, 1.62, 90, 1], [36.2, -1.62, 270, 3], [22.65, -15.5, 0, 4], [-22.65, -21, 0, 8], [-19.35, 17, 180, 2], [19.35, 19, 180, 0]], [[[[-62, 1.0], [-24, 1.0], [-19.9, 5], [-19.9, 70]], 5.5, 0.1, 5], [[[22, -70], [22, -6], [26, -1.0], [66, -1.0]], 5, 0.6, 7]]], ['Van', 1.5, [[32.6, 1.6, 90, 6], [-19.4, -12.5, 180, 0]], []]]) {
        const o = src.getObjectByName(n); if (!o) continue; const k = bake(new Kit(), o, o.matrixWorld.clone().invert(), m => /paint/.test(m) ? 1 : 0, m => M.glow > 0 && /car_light/.test(m) ? 0.7 : M.glow > 0 && /car_tail/.test(m) ? 0.4 : 0), tint = i => new THREE.Color(TINTS[i % TINTS.length]);
        const items = [...parked.map(([x, z, f, c]) => ({ m: at(x, 0, z, rad(f)), x, z, r, y0: 0, y1: 1.5, tint: tint(c) })), ...moving.map(([path, sp, off, c]) => { const L = life.pathLength(path), it = { m: at(0, -50, 0), r: r + 0.6, y0: 0, y1: 1.5, tint: tint(c), x: 0, z: 0, path, L };
          it.pos = t => { const p = life.along(path, ((t * sp + off * L * 2) % (L * 2)), 3); return p; }; it.pose = t => { const p = it.pos(t); it.m = at(p.x, p.done ? -50 : 0, p.z, rad(p.heading)); }; movers.push(it); return it; })];
        instanced(n, k.geo(), items); } }));
    if (crowdOn) jobs.push((async () => {
      const models = new Set(Object.values(s.charDefs ?? {}).map(d => (d.model ?? '').replace('lib/char_town_', '')));
      let pool = EXTRAS_POOL.filter(i => !models.has(i)); if (pool.length < 7) pool = EXTRAS_POOL; const kids = pool.filter(i => /^kid/.test(i)), big = pool.filter(i => !/^kid/.test(i)); if (!kids.length) kids.push('kid_afro');
      const ids = [...new Set([...big.slice(0, 8), ...kids.slice(0, 2)])]; const src = await loadPeople(ids); let n = 0, b = 0, kd = 0;
      const P = []; const person = (kid, r, pos, pose) => { const id = kid ? kids[kd++ % Math.min(2, kids.length)] : big[b++ % Math.min(8, big.length)], e = makeExtra(id, n, src[id]); const it = { e, id, r, y0: 0, y1: TOWN_CAST[id].height, pos, pose: t => { e.reset(); pose(e, t); e.breathe(t); }, tint: new THREE.Color(TINTS[(n * 7 + 3) % TINTS.length]).offsetHSL((R(n) - 0.5) * 0.05, -0.06, (R(n + 3) - 0.5) * 0.1), x: 0, z: 0 }; n++; P.push(it); movers.push(it); return it; };
      const stroller = (kid, path, speed, offset, gait) => { const go = (e, t) => life.stroll(e, t, path, { speed, offset, gait }), it = person(kid, 0.34, null, go); it.pos = t => { it.e.reset(); go(it.e, t); return { x: it.e.group.position.x, z: it.e.group.position.z }; }; return it; };
      const stand = (kid, x, z, f, pose) => person(kid, 0.36, () => ({ x, z }), (e, t) => { e.at(x, z, f); pose(e, t); });
      const pair = (x, z, dx, dz, kid2 = false) => { const a = stand(false, x, z, 0, () => {}), c = stand(kid2, x + dx, z + dz, 0, () => {}); a.pose = t => { a.e.reset(); c.e.reset(); a.e.at(x, z, 0); c.e.at(x + dx, z + dz, 0); life.chat(a.e, c.e, t); a.e.breathe(t); c.e.breathe(t); }; c.pose = () => {}; c.lead = a; a.mate = c; };
      const sitter = (x, z, f, look) => person(false, 0.4, () => ({ x, z }), (e, t) => { life.idle(e, t, look ? { look } : {}); e.at(x, z, f, 0.54 - e.leg); e.pose({ legL: 84, legR: 84, armL: [28, 4, 0], armR: [28, 4, 0] }); });
      const N = -3.42, S = 3.36, ring = (r, d) => Array.from({ length: 17 }, (_, i) => [r * Math.cos(d * i / 16 * PI * 2), -10 + r * Math.sin(d * i / 16 * PI * 2)]);
      stroller(false, [[-24, N], [24, N]], 1.15, 0.08); stroller(false, [[18, N], [-18, N]], 1.0, 0.55); stroller(false, [[-26, S], [26, S]], 1.25, 0.32); stroller(false, [[15, S], [-15.5, S]], 0.95, 0.74); stroller(true, [[-16, S], [16, S]], 1.5, 0.12, 'skip'); stroller(false, [[24.5, N], [45, N]], 1.1, 0.4); stroller(false, [[-25, N], [-45, N]], 1.1, 0.2);
      stroller(false, ring(3.15, 1), 0.9, 0.1); stroller(false, ring(3.3, -1), 1.05, 0.5); stroller(true, ring(3.0, 1), 1.9, 0.62, 'run'); stroller(true, ring(3.0, 1), 1.9, 0.67, 'run');
      stroller(false, [[-4.6, -5.6], [-0.4, -5.7], [4.8, -5.6]], 0.9, 0.3); stroller(false, [[-3.2, -19.0], [3.4, -18.9]], 0.8, 0.8);
      stroller(false, [[24.2, -7], [24.2, -34]], 1.1, 0.15); stroller(false, [[-24.2, -7], [-24.2, -34]], 1.1, 0.6); stroller(false, [[-24.2, 7], [-24.2, 32]], 1.0, 0.4); stroller(false, [[17.4, 6], [17.4, 11]], 0.9, 0.5);
      stroller(false, [[28.8, 9.8], [43.6, 9.8]], 1.0, 0.25); stroller(true, [[36, 11], [36, 20], [36, 11]], 1.7, 0.4, 'skip'); stroller(false, [[36.6, 20], [36.6, 7]], 0.9, 0.7);
      pair(-13.6, -3.0, 0.85, 0.25); pair(12.6, -3.55, 0.8, -0.3); pair(3.3, -13.6, -0.2, 0.85, true); pair(-3.0, -16.4, -0.3, -0.8); pair(9.4, 3.9, 0.8, 0.2); pair(-7.6, 4.0, 0.8, -0.15, true); pair(34.4, 7.6, 0.85, 0.2); pair(25.0, -3.5, 0.3, 0.8); pair(-28.4, 3.6, 0.85, 0.1); pair(28.6, -13.0, 0.2, 0.8);
      sitter(-3.55, -7.6, 90); sitter(-3.55, -7.0, 90); sitter(2.55, -6.95, -28); sitter(-3.5, 4.1, 180); sitter(3.7, 4.1, 180); sitter(36.3, 12.0, 180); sitter(-2.45, -13.15, 34);
      stand(false, 5.55, -13.2, -90, (e, t) => life.idle(e, t, { look: [2, 1, -12.5], mood: 'happy' })); stand(false, -5.55, -17.2, 90, (e, t) => { life.idle(e, t, { mood: 'happy' }); life.talkGesture(e, t, 0.5); });   // stall keepers
      // more company on the square and by the shops: little groups and people looking in the windows
      pair(-1.6, -14.6, 0.8, 0.2); pair(1.9, -16.9, 0.75, -0.35, true); pair(5.2, -8.0, -0.55, 0.6); pair(-5.0, -11.6, 0.3, -0.8); stand(true, 0.6, -13.0, 200, (e, t) => life.idle(e, t, { look: [0, 1.6, -10], mood: 'happy' }));
      stand(false, -12.2, -4.55, 180, (e, t) => life.idle(e, t, {})); stand(false, 10.4, -4.6, 180, (e, t) => life.idle(e, t, {})); stand(true, 11.2, -4.55, 172, (e, t) => life.idle(e, t, { mood: 'happy' })); stand(false, 28.4, -4.5, 180, (e, t) => life.idle(e, t, {}));
      stroller(false, [[8.5, S], [-9.5, S]], 1.1, 0.02); stroller(false, [[-9, N], [15.5, N]], 1.2, 0.86); stroller(false, [[-6.2, -6.2], [-5.9, -18.6]], 0.95, 0.4);
      // crowd: { gather: [x, z], n: 60, r0: 2.6 } = the whole town comes to look: rings of people round a spot, all facing it (a monster, a speech, a contest)
      if (opts.crowd?.gather) { const [gx, gz] = opts.crowd.gather, top = opts.crowd.y ?? 1.4; let left = opts.crowd.n ?? 60; for (let r = opts.crowd.r0 ?? 2.6; left > 0; r += 0.72) { const m = Math.floor(2 * PI * r / 0.72); for (let i = 0; i < m && left > 0; i++) { const a = (i + 0.5 * R(i + r * 9)) / m * 2 * PI, x = gx + r * Math.sin(a), z = gz + r * Math.cos(a); left--;
        stand(R(i * 3 + r) < 0.25, x, z, a * 180 / PI + 180, (e, t) => { life.idle(e, t, { look: [gx, top, gz], attention: 0.95, mood: opts.crowd.mood ?? 'calm' }); if (e.seed > 0.6) life.react(e, (t + e.seed * 9) % 6, 0.4, e.seed > 0.8 ? 'point' : 'cheer', { hold: 1.4, amount: opts.crowd.energy ?? 0.8 }); }); } } }
      people = { list: P, src, meshes: {} };
      for (const id of ids) { const mine = P.filter(p => p.id === id); if (!mine.length) continue; const ms = []; for (const j of JOINTS) { const g = src[id].geos[j]; g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 3), 3)); const me = new THREE.InstancedMesh(g, mat, mine.length); me.name = `TownLife_${id}_${j}`; me.castShadow = me.receiveShadow = true; me.frustumCulled = false; G.add(me); ms.push([j, me]); }
        const fm = src[id].face.mat; patch(fm, U, 'plain', { skin: true }); const fg = src[id].face.mesh.geometry; fg.translate(0, src[id].face.mesh.position.y, 0); const fme = new THREE.InstancedMesh(fg, fm, mine.length); fme.name = `TownLife_${id}_Face`; fme.frustumCulled = false; fme.renderOrder = 2; G.add(fme); ms.push(['Face', fme]); people.meshes[id] = { mine, ms }; }
    })());
    await Promise.all(jobs); st.key = null;
  })();

  // ---- the automatic clearing: which props and people stay out of this shot
  const TMP = new THREE.Box3();
  function obstacles(own) {        // everything the episode itself brought into the town (props, animals, vehicles), as boxes
    const out = [], hidden = o => { for (let a = o; a; a = a.parent) if (!a.visible) return true; return false; };
    const visit = (o, depth) => { if (!o.visible || o.isLight || o.isCamera) return; TMP.makeEmpty(); if (o.isMesh || o.children.length) TMP.setFromObject(o); if (TMP.isEmpty()) return; const w = Math.max(TMP.max.x - TMP.min.x, TMP.max.z - TMP.min.z);
      if ((w > 5 || TMP.min.y < -10) && depth < 3 && o.children.length) return o.children.forEach(c => visit(c, depth + 1)); if (w < 20 && TMP.max.y > 0 && TMP.max.y > -5) out.push(TMP.clone()); };
    const locs = new Set(Object.values(s.locs ?? {}).map(l => l.root)); locs.add(s.room); locs.add(root); const ch = new Set(Object.values(s.chars ?? {}).map(c => c.group));
    for (const o of s.scene.children) if (!locs.has(o) && !ch.has(o) && !hidden(o)) visit(o, 0);
    for (const o of root.children) if (o !== G && !own.has(o) && !/^TownFar/.test(o.name)) visit(o, 0);
    return out;
  }
  function blocked(it, smp, boxes) {
    const near = (x, z, r) => Math.hypot(it.x - x, it.z - z) < it.r + r;
    if (it.soft) { return smp.some(q => Math.hypot(it.x - q.cam.x, q.cam.y - 0.05, it.z - q.cam.z) < 0.35) || boxes.some(b => it.x > b.min.x && it.x < b.max.x && it.z > b.min.z && it.z < b.max.z && b.min.y < 0.1); }
    for (const q of smp) {
      if (it.pos) { const p = q.pos.get(it); it.x = p.x; it.z = p.z; }
      const cy = clamp(q.cam.y, it.y0, it.y1); if (Math.hypot(it.x - q.cam.x, cy - q.cam.y, it.z - q.cam.z) < it.r + (it.high ? 0.7 : 1.15)) return true;
      if (!it.high) for (const c of q.chars) if (near(c.x, c.z, 0.5)) return true;
      if (it.pos && near(q.focus.x, q.focus.z, 1.5)) return true;      // nobody idles right behind the thing the shot is about
      const aims = [q.focus, ...q.chars.filter(c => c.inView)];
      for (const a of aims) { const dx = a.x - q.cam.x, dz = a.z - q.cam.z, L = Math.hypot(dx, dz) || 1, u = ((it.x - q.cam.x) * dx + (it.z - q.cam.z) * dz) / (L * L); if (u <= 0 || u >= 1) continue; const px = q.cam.x + dx * u, pz = q.cam.z + dz * u, py = lerp(q.cam.y, a.y, u); if (Math.hypot(it.x - px, it.z - pz) < it.r + 0.45 * (0.4 + u) && py > it.y0 - 0.45 && py < it.y1 + 0.45) return true; }
    }
    if (!it.high || it.y0 < 2.4) for (const b of boxes) for (const q of it.pos ? smp : [null]) { if (q) { const p = q.pos.get(it); it.x = p.x; it.z = p.z; } if (it.x > b.min.x - it.r - 0.12 && it.x < b.max.x + it.r + 0.12 && it.z > b.min.z - it.r - 0.12 && it.z < b.max.z + it.r + 0.12 && it.y1 > b.min.y && it.y0 < b.max.y) return true; }
    return false;
  }
  function plan(samples, own) {
    const smp = samples(q => { q.lt = life.ambientClock.t ?? q.t; q.boxes = obstacles(own); }), boxes = smp.flatMap(q => q.boxes ?? []);
    for (const q of smp) q.pos = new Map(movers.map(m => [m, m.pos(q.lt)]));
    for (const S of sets) if (!S.always) for (const it of S.items) it.hidden = blocked(it, smp, boxes);
    // a string of lights is one thing: near the lens or across a face, the wire goes together with all its bulbs
    for (const { wm, bulbs } of runs) { const off = bulbs.some(b => b.hidden || smp.some(q => Math.hypot(b.x - q.cam.x, b.y1 - 0.4 - q.cam.y, b.z - q.cam.z) < 2.6)); wm.visible = !off; for (const b of bulbs) b.hidden = off; }
    if (people) { for (const p of people.list) p.hidden = blocked(p, smp, boxes); for (const p of people.list) if (p.lead) p.hidden = p.lead.hidden = p.hidden || p.lead.hidden; }
    // two background people never stand in each other: the later one gives way
    if (people) people.list.forEach((p, i) => { if (!p.hidden) for (let j = 0; j < i; j++) { const o = people.list[j]; if (!o.hidden && o !== p.lead && smp.some(q => { const a = q.pos.get(p), b = q.pos.get(o); return Math.hypot(a.x - b.x, a.z - b.z) < 0.5; })) { p.hidden = true; if (p.lead) p.lead.hidden = true; if (p.mate) p.mate.hidden = true; break; } } });
    for (const S of sets) if (!S.always) fill(S, S.items.filter(i => !i.hidden));
  }
  const M4 = new THREE.Matrix4();
  return { group: G, ready, sets, get people() { return people; },
    clock: t => life.ambientClock.t ?? t,             // the episode's town time (hour freezes it)
    update(lt, t, shot, samples, own) {
      const key = shot?.i ?? 'still'; if (key !== st.key && samples) { plan(samples, own); st.key = key; }
      for (const m of movers) if (!m.e && !m.hidden) m.pose(lt);
      for (const S of sets) if (S.items.some(i => i.path)) fill(S, S.items.filter(i => !i.hidden));
      if (people) { for (const p of people.list) if (!p.hidden) p.pose(lt);
        for (const { mine, ms } of Object.values(people.meshes)) { const show = mine.filter(p => !p.hidden); for (const p of show) { p.e.group.updateMatrixWorld(true); }
          for (const [j, me] of ms) { me.count = show.length; me.visible = show.length > 0; show.forEach((p, i) => { me.setMatrixAt(i, p.e[FIELD[j === 'Face' ? 'Head' : j]].matrixWorld); if (j !== 'Face') me.geometry.attributes.aTint.setXYZ(i, p.tint.r, p.tint.g, p.tint.b); }); me.instanceMatrix.needsUpdate = true; if (j !== 'Face') me.geometry.attributes.aTint.needsUpdate = true; me.boundingSphere = null; me.boundingBox = null; } } }
      if (flock) { flock.items.forEach((b, i) => { const a = lt * 0.16 + i * 0.13 + 0.05 * Math.sin(lt + i), r = 26 + 3 * Math.sin(i * 2.7), g = i < 8 ? [-6, -34] : [28, -26]; b.m = at(g[0] + r * Math.cos(a), 19 + 2.2 * Math.sin(i * 1.7) + Math.sin(lt * 0.5 + i), g[1] + r * 0.6 * Math.sin(a), -a, 0.8 + 0.3 * R(i), 0, 0.5 * Math.sin(lt * 7 + i * 1.9) * (Math.sin(lt * 0.6 + i) > -0.2 ? 1 : 0.1)); }); fill(flock, flock.items); }
      if (hot) { hot.items.forEach((b, i) => { b.m0 ??= b.m.clone(); b.m = new THREE.Matrix4().makeTranslation(lt * 0.25, 0.7 * Math.sin(lt * 0.3 + i), 0).multiply(b.m0); }); fill(hot, hot.items); }
      if (flies) { const f = st.focus ?? { x: 0, z: 0 }; flies.items.forEach((b, i) => { const w = lt * (0.10 + 0.1 * R(i)), x = f.x + (R(i + 20) - 0.5) * 14 + 0.6 * Math.sin(w * 6 + i), z = f.z + (R(i + 60) - 0.5) * 14 + 0.6 * Math.cos(w * 5 + i * 2), y = 0.35 + 2.3 * R(i + 90) + 0.25 * Math.sin(lt * 0.9 + i), dc = st.cam ? Math.hypot(x - st.cam.x, y - st.cam.y, z - st.cam.z) : 9, df = st.cam ? Math.hypot(f.x - st.cam.x, f.z - st.cam.z) : 0, on = dc < df + 0.4 ? 0 : clamp(1.4 * Math.sin(lt * (1.1 + R(i)) + i * 3), 0, 1); b.m = at(x, y, z, 0, Math.max(0.01, on)); }); fill(flies, flies.items); }
    },
    aim(f, c) { st.focus = f; st.cam = c; },
  };
}
