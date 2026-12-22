// INSPECTOR SQUINT, the family (22 Dec 2026): not a film.  A studio and a dusk kitchen for tools/family-stills.mjs (sheets, line-up, poses)
// and a six-second silent rig test (frames 0-179: Wren walks in, stops, changes her face, points).
//   ?cast=wren,mom,squint     who is loaded (also wren_a / wren_b / wren_c when the variant GLBs exist, and dottie, the old show)
//   globalThis.FAM.hook(s, info)     set by the tool: poses people, camera and lights for one still, after acting and before the picture is drawn
import { clayify } from '../../web/src/squint-family-clay.js';
import { softRender } from '../../web/src/engine/accum.js';
import { applyFraming } from '../../web/src/engine/camera.js';
import { QUALITY } from '../../web/src/quality.js';
import * as cam from '../../web/src/engine/cam.js';
import { SQUINT_CAST, SquintFace, reach } from '../../web/src/squint-cast.js';
import { FAMILY, FACES, sculpt, grab } from '../../web/src/squint-family.js';

const Q = new URLSearchParams(location.search), who = (Q.get('cast') ?? 'wren').split(',');
export const FAM = globalThis.FAM ??= { samples: +(Q.get('samples') ?? 16) };
const ALL = { ...FAMILY, squint: SQUINT_CAST.squint, dottie: { model: 'char_dottie', scale: 1.36, skin: '#F2B890', bend: true } };
for (const v of 'abc') ALL['wren_' + v] = { ...FAMILY.wren, model: 'lib/char_wren_' + v };
export const characters = Object.fromEntries(who.map(n => [n, ALL[n]]));
export const props = [{ name: 'fam', file: 'lib/prop_family.glb' }, { name: 'sq', file: 'lib/prop_squint.glb' }];
export const set = { model: 'lib/set_kitchen.glb', noCast: /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain|Floor)/ };
export const locations = { kitchen: { main: true, light: 'squintDusk', bounds: { x: [-2.25, 2.25], y: [0.1, 2.6], z: [-2.15, 2.6] } } };
export const defaultLoc = 'kitchen';

const HIDE = /^(TableTop|TableLeg|Chair|FruitBowl|Fruit\d|Banana|Pendant|DishTowel|CandyJar|Magnet|Calendar|KidDrawing|KitchenWin_Moon|KitchenWin_Star|SinkMat|DoorBottle|Jelly|Veg|SillLeaf|SillPot|Clock|Curtain|BreadBox|CuttingBoard|Wall_Front|Skirting_Front|Kettle|ShelfMug0)/;
const PAINT = { kitchen_wall: '#3E7F84', kitchen_cab: '#DCCFB0', kitchen_kick: '#2C5559', KitchenDoor_paint: '#D9CBA8', trim: '#EADFC6', kitchen_ceiling: '#CFC6B2', fridge: '#D9D0B8', oven: '#D8CDB2', hood: '#8FA99C', pot: '#D8C9A0', ovenglow: '#000000' };
export function setup(s) {
  const T = s.THREE, o = n => s.lib.sq.getObjectByName(n) ?? s.lib.fam.getObjectByName(n); s.squintTable = [0, 0, 0]; s.T3 = T;
  for (const [n, m] of s.props) if (HIDE.test(n) && m.parent) { m.visible = false; s.rest.get(m).v = false; }
  for (const [n, c] of Object.entries(PAINT)) s.mats[n]?.color.set(c);
  s.mats.ovenglow?.emissive.set('#000'); s.mats.kitchen_counter?.color.set('#6f9a90'); s.mats.kitchen_floor?.color.set('#B9AE92');
  if (s.mats.nightsky) { const m = s.mats.nightsky; m.color.set('#000'); m.emissive.set('#fff'); m.emissiveMap = dusk(T); m.emissiveIntensity = 0.62; m.needsUpdate = true; const g = s.obj('KitchenWin_Sky').geometry; g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - b.min.x) / (b.max.x - b.min.x), (P.getY(i) - b.min.y) / (b.max.y - b.min.y)); }
  s.mats.doorstub?.color.set('#2E5A5E'); s.mats.doorstubfloor?.color.set('#6B6248'); s.famHall = new T.PointLight('#ffc27a', 0, 3, 2); s.scene.add(s.famHall);
  s.bits = {}; for (const n of ['Mop', 'Basket', 'Bowl', 'Stool']) { s.bits[n] = o(n); o(n).visible = false; } for (const c of s.lib.sq.children) c.visible = false; s.bits.Lamp = o('Lamp');
  clayify(s.lib.fam, { all: { dents: 0.0026, prints: 0.0007 } }); clayify(s.lib.sq);
  for (const n of who) if (/^(wren|mom)/.test(n)) { if (n === 'mom') Object.assign(s[n], { mouthDrop: 0.0440, browThick: 0.19, lash: true }); else s[n].mouthDrop = 0.0535; sculpt(s[n]); }
  if (s.squint) { clayify(s.squint.group); s.sqFace = new SquintFace(s.squint); }
  for (const n of ['LampBulb', 'LampShade', 'LampInner', 'LampTrim', 'LampCord']) o(n).castShadow = false;
  s.key.shadow.camera.near = 0.4; s.key.shadow.mapSize.set(2048, 2048); s.rim.shadow.mapSize.set(1024, 1024);
  const R = s.famRim = new T.DirectionalLight('#86c4e6', 0); R.castShadow = true; R.shadow.mapSize.set(1536, 1536); R.shadow.bias = -0.0012; R.shadow.normalBias = 0.004; s.scene.add(R, R.target);          // own window rim: look 2 sends the stage's rim through its window board
  Object.assign(QUALITY.look2.night.rim2, { color: '#ffd488', intensity: 0.45 });          // only evidence is red: look 2's orange edge light turns skin red on the shadow side (this page only)
  softRender(s, { samples: FAM.samples, lens: 0.012, dome: { light: s.squintDome, high: '#a9ccd4', low: '#d8b98c' }, area: () => [{ light: s.key, radius: 0.16 }, { light: s.famRim, radius: 0.35 }, { light: s.squintLamp, radius: 0.05 }] });
  s.famLight = (P, o = {}) => lights(s, P, o);
}
// squintDusk, moved from his table top to people: P = the middle of the group on the floor.  Warm key from the left, cool window rim, a lamp you can see.
function lights(s, [x, y, z], { key = 15, from = [-1.35, 2.15, 1.75], at = [0, 0.75, 0], rim = 1.6, rimFrom = [1.7, 2.1, -2.0], lamp = null, lampI = 9, dome = 0.55, fill = 0.30, exp = 1.12, angle = 0.62, glow = 0.6 } = {}) {
  s.renderer.toneMappingExposure = exp; s.rim.intensity = 0; s.practical.intensity = 0; s.key.intensity = key; s.key.position.set(x + from[0], y + from[1], z + from[2]); s.key.target.position.set(x + at[0], y + at[1], z + at[2]); s.key.angle = angle;
  s.famRim.intensity = rim; s.famRim.position.set(x + rimFrom[0], y + rimFrom[1], z + rimFrom[2]); s.famRim.target.position.set(x, y + 0.7, z); Object.assign(s.famRim.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 0.3, far: 8 }); s.famRim.shadow.camera.updateProjectionMatrix();
  s.squintDome.intensity = dome; s.squintDome.target.position.set(x, y + 0.6, z); Object.assign(s.squintDome.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.3, far: 7 }); s.squintDome.shadow.camera.updateProjectionMatrix();
  const L = s.bits.Lamp, on = !!lamp; L.visible = on; s.squintLamp.intensity = on ? lampI : 0; s.squintGlow.intensity = on ? glow : 0;
  if (on) { L.position.set(...lamp); L.scale.setScalar(1.35); s.squintLamp.position.set(lamp[0], lamp[1] + 0.05, lamp[2]); s.squintLamp.target.position.set(lamp[0], 0, lamp[2] + 0.12); s.squintLamp.shadow.camera.far = 4; s.squintGlow.position.set(lamp[0], lamp[1] - 0.05, lamp[2] - 0.2); }
  s.famHall.intensity = 0; s.squintBounce.intensity = fill; s.squintBounce.distance = 3.2; s.squintBounce.position.set(x + 0.35, y + 0.55, z + 1.25); for (const l of [s.key, s.famRim, s.squintDome, s.squintLamp]) { l.target.updateMatrixWorld(true); }
}
function dusk(T) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 420);
  for (const [p, q] of [[0, '#16324f'], [0.35, '#2c5a7c'], [0.62, '#6d9db0'], [0.80, '#c9d2bd'], [1, '#e9dcae']]) k.addColorStop(p, q); g.fillStyle = k; g.fillRect(0, 0, 512, 420);
  g.filter = 'blur(5px)'; g.fillStyle = '#1d3b4b'; g.beginPath(); for (const [x, y] of [[-10, 430], [-10, 330], [70, 285], [150, 335], [190, 335], [190, 375], [300, 375], [300, 345], [385, 300], [470, 350], [530, 350], [530, 430]]) g.lineTo(x, y); g.fill(); for (const [x, y, r] of [[235, 345, 34], [285, 338, 40], [330, 352, 26], [262, 318, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#ffd98c'; g.fillRect(60, 345, 16, 20); g.fillRect(410, 352, 16, 18); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
Object.assign(FAM, { FACES, grab, reach, who });

// ---- the rig test: an ordinary track (engine/tracks.js), an ordinary expr(), ordinary acting
const A = cam.F([0.15, 1.02, 2.55], [0.02, 0.66, -0.1], { fov: 34, focus: [0, 0.8, 0] });
const walker = who.find(n => /^wren/.test(n)) ?? who[0];
export const scene = { tracks: { [walker]: [ { t: 0, at: [-1.55, -0.15], face: 90, expr: { eyes: 'half', brows: 'neutral', mouth: 'flat' } }, { t: 3.0, at: [0.05, 0.0], face: 18, look: [0.6, 0.6, 2.2] },
  { t: 3.6, look: [1.2, 0.2, 1.0], expr: { mood: 'suspicious' } }, { t: 4.5, pose: { armR: [84, 6, 0], elbowR: 6 }, look: [0.4, 0.8, 2.4], expr: { mood: 'happy' } } ] }, camera: [cam.seg('kitchen', 0, 6, cam.take(A, []), { subject: [walker] })] };
export function base(s, c) { s.now = c.T; for (const n of who) if (n !== walker) s[n].hide(); if (s.squint) s.squint.auto = { idle: 0, blink: false, talk: 0 }; }
export const beats = [{ id: 'sheet', shots: [{ pos: A.pos, look: A.look }] }];
export function beforeRender(s, info) {
  if (info.cam) { applyFraming(s.camera, { ...info.cam }, 0, 0); }
  s.famLight([0, 0, 0], { lamp: [0.75, 1.62, -0.95] }); s.soft.focus = info.focusDist; for (const k in s.bits) if (k !== 'Lamp') s.bits[k].visible = false; FAM.hook?.(s, info);
}
