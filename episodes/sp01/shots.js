// sp01 — Secret Puppy, Episode 1: "When your sister hides a PUPPY in her closet"   (~80 s, three sets: front yard, Dottie's bedroom, kitchen)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
//
// RECAP (beats rc1-rc3, Bean's voice-over L01-L03): Dottie finds Waffles under the snowy hedge, hides him behind her back from Mom
// at the front door, and the camera pushes into her closet where Waffles peeks out. Every later episode opens on exactly these three
// beats (import { recapBeats, setupSeries, RECAP_END } from '../sp01/shots.js' and copy L01-L03 voices) and then match-moves OUT of the
// closet from RECAP_END, with the theme running across the join (see b04 below: Ep 1 does the same move).
// DAY 1: Bean catches her; she blackmails him (the remote Duchess chewed). Dinner: Mom repeats NO PETS, Waffles barks under the table,
// Dottie blames Bean's tummy, Bean's real tummy gurgles, Mom lifts the cloth [REHOOK] and finds only Duchess (Waffles is in Dottie's
// hood). Bean is sent to his room; Mom hangs the gold-star chart: 20 stars and we'll TALK about a pet. Tease: the cat saw everything.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};
export const set = { model: 'lib/set_bedroom.glb', noCast: /^(Wall_|Ceiling|Skirting|BedroomWin_|BedroomDoor_Stub|Curtain|NightLight|GlowStar|UnderBed|ClosetDark|CeilingLamp)/ };
export const props = [{ name: 'pup', file: 'lib/char_puppy.glb' }, { name: 'cat', file: 'lib/char_cat.glb' }];
export const locations = {
  yard: { model: 'lib/set_frontyard.glb', light: 'yardNight', noCast: /^(Ground|SkyDome|SkyMoon|TreeLine|SnowTreeLine|Road|Sidewalk|FrontPath|Xmas|FrontDoor_Stub|StreetLamp.*Bulb|PorchLight|N\d)/,
    bounds: { x: [-9, 9], y: [0.08, 6], z: [0.3, 12] } },
  bed: { main: true, light: 'bedNight' },
  kitchen: { model: 'lib/set_kitchen.glb', light: 'kitchenNight', noCast: /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain)/,
    bounds: { x: [-2.35, 2.35], y: [0.08, 2.6], z: [-2.25, 2.25] } },
};
export const defaultLoc = 'bed';

// ---- helpers
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
// a point in front of / beside a mark: d forward, side > 0 = the character's left (+x when facing +z)
const fwdPt = (P, f, d, y, side = 0) => [P[0] + sin(rad(f)) * d + cos(rad(f)) * side, y, P[1] + cos(rad(f)) * d - sin(rad(f)) * side];
// free camera placed relative to a mark: off = degrees round from the character's front
const frontCam = (P, f, d, y, ly, off = 0, fov = 44, extra = {}) => { const a = rad(f + off); return { pos: [P[0] + sin(a) * d, y, P[1] + cos(a) * d], look: [P[0], ly, P[1]], fov, ...extra }; };
// kneel: legs folded back flat, hips dropped (one-piece toy legs)
const kneel = (k = 1, ch) => ({ legL: -85 * k, legR: -85 * k, lift: -(ch.leg - 0.085) * k });
const pulse = (t, at, len = 0.22) => { const u = (t - at) / len; return u > 0 && u < 1 ? sin(u * PI) : 0; };

// ---- marks
// yard
const PUP_HEDGE = [1.8, 1.45], DY = [1.25, 1.75], DPORCH = [0.36, 1.0], MDOOR_Y = [0, 0.12];
// bedroom
const PUP_CLOSET = [1.66, 0.11, -0.88], DB = [1.0, -1.45], BDOOR = [0.9, 0.9], CAT_BED = [-1.45, 0.52, -0.95];
// kitchen
const DS = [-0.85, -0.17], BS = [-0.25, -0.17], DSY = 0.044, BSY = 0.08, MK = [0.45, 0.45], FMK = -90;
const LAP = [-0.85, 0.40, 0.05], CAT_UNDER = [-0.2, 0, 0.5], DSTAND = [-1.45, 0.05], DFR = [0.45, -0.45], MFR = [1.08, -1.0];
const BDOOR_K = [-2.05, 0.75];
const FCH = faceTo(MFR, [1.6, -1.37]);

// ---- the recap's last frame: every later episode starts its first shot here and pulls back out of the closet
export const RECAP_END = { pos: [0.95, 0.56, -0.97], look: [1.58, 0.26, -0.88], fov: 40 };
const RECAP_PUSH = { pos: [0.6, 0.62, -1.02], dolly: [0.7, -0.12, 0.1] };   // mid-point + dolly: ends exactly at RECAP_END.pos

// ---- series setup (Waffles, the hood, Duchess, the remote): shared by every episode
export function setupSeries(s) {
  // Waffles: the library puppy + a copy that rides in Dottie's hood
  const nodes = root => { const n = k => root.getObjectByName(k);
    return { root, body: n('PuppyBody'), head: n('PuppyHead'), jaw: n('PuppyJaw'), tongue: n('PuppyTongue'), earL: n('PuppyEarL'), earR: n('PuppyEarR'),
      eyes: [n('PuppyEyeL'), n('PuppyEyeR')], tail: n('PuppyTail'), legs: { FL: n('PuppyLegFL'), FR: n('PuppyLegFR'), BL: n('PuppyLegBL'), BR: n('PuppyLegBR') } }; };
  s.pup = nodes(s.lib.pup);
  const hoodPup = s.lib.pup.clone(true); s.dottie.torso.add(hoodPup); s.pupH = nodes(hoodPup);
  // Dottie's hoodie hood: a soft pouch on her back (big enough to hide a puppy)
  s.hood = s.prim('sphere', [0.12], { color: '#c2457a', rough: 0.9, parent: s.dottie.torso, pos: [0, -0.005, -0.155] }); s.hood.scale.set(1.15, 1.0, 0.8); s.rest.get(s.hood)?.s.copy(s.hood.scale);
  const rim = s.prim('sphere', [0.1], { color: '#9c3460', rough: 0.95, parent: s.dottie.torso, pos: [0, 0.07, -0.16] }); rim.scale.set(1.2, 0.35, 0.85); s.rest.get(rim)?.s.copy(rim.scale);
  // Duchess: the library cat recoloured grey, pink bow
  const cat = s.cat = s.lib.cat; const cn = k => cat.getObjectByName(k);
  cat.traverse(o => { if (o.isMesh) { const m = o.material; if (m.name === 'catfur') m.color.set('#8d93a0'); if (m.name === 'catstripe') m.color.set('#5b6170'); } });
  s.catN = { body: cn('CatBody'), head: cn('CatHead'), tail: cn('CatTail'), legs: ['CatLegFL', 'CatLegFR', 'CatLegBL', 'CatLegBR'].map(cn), eyeW: [cn('CatEyeWhiteL'), cn('CatEyeWhiteR')], pupils: [cn('CatPupilL'), cn('CatPupilR')] };
  for (const sx of [-1, 1]) s.prim('sphere', [0.028], { color: '#ff6fae', rough: 0.5, parent: s.catN.head, pos: [0.05 + sx * 0.03, 0.12, -0.02] });
  s.prim('sphere', [0.015], { color: '#e0458c', rough: 0.5, parent: s.catN.head, pos: [0.05, 0.12, -0.02] });
  s.pupLight = s.addLight('point', { color: '#ffd9a0', distance: 1.4, pos: [1.2, 0.6, -0.8] });
}

// Waffles' pose. P = s.pup (world) or s.pupH (hood). at = [x, y, z] (parent space), f = facing, k = scale
export function pup(P, c, { at = [0, 0, 0], f = 0, k = 0.75, sit = 0, wag = 1, bark = 0, yaw = 0, pitch = 0, tilt = 0, tongue = 0, ears = 0, walkSp = 0, shiver = 0 } = {}) {
  P.root.visible = true; P.root.position.set(at[0], at[1], at[2]); P.root.rotation.set(0, rad(f), 0); P.root.scale.setScalar(k);
  const br = sin(c.T * 5.5) * 0.004, sh = shiver ? sin(c.T * 55) * 0.004 * shiver : 0;
  P.body.position.set(sh, 0.17 - 0.07 * sit + br, 0); P.body.rotation.set(-0.45 * sit, 0, 0);
  P.head.rotation.set(rad(-pitch) + 0.45 * sit, rad(yaw), rad(tilt + 5 * sin(c.T * 1.7)));
  P.jaw.rotation.set(0.55 * bark, 0, 0);
  P.tongue.scale.setScalar(tongue > 0 ? 1 : 0.001); P.tongue.rotation.set(tongue > 0 ? -0.2 + 0.25 * sin(c.T * 18) * tongue : 0, 0, 0);
  const flap = sin(c.T * 9) * 0.08 + bark * 0.35;
  P.earL.rotation.set(0, 0, 0.25 * ears + flap); P.earR.rotation.set(0, 0, -(0.25 * ears + flap));
  const blink = (c.T * 0.7 + 0.3) % 3.1 < 0.12 ? 0.1 : 1; for (const e of P.eyes) e.scale.set(1, blink, 1);
  P.tail.rotation.set(-0.35, sin(c.T * 15) * 0.65 * wag, 0);
  const w = walkSp ? sin(c.T * walkSp) * 0.6 : 0;
  P.legs.FL.rotation.set(0.45 * sit + w, 0, 0); P.legs.FR.rotation.set(0.45 * sit - w, 0, 0);
  P.legs.BL.rotation.set(1.25 * sit - w, 0, 0); P.legs.BR.rotation.set(1.25 * sit + w, 0, 0);
}
// Waffles in the hood: peek 0 = hidden inside the pouch, 1 = head over Dottie's shoulder
export function hoodPup(s, c, peek = 0, o = {}) {
  pup(s.pupH, c, { at: [0, lerp(-0.13, 0.12, peek), lerp(-0.17, -0.27, peek)], f: 180, k: 0.45, sit: 1, wag: 0.6 * peek, ...o });
  s.pupH.root.visible = peek > 0.02;
}
// Duchess' pose (world)
export function catPose(s, c, { at = [0, 0, 0], f = 0, k = 1, look = 0, pitch = -6, glare = false, tailWag = 1 } = {}) {
  const N = s.catN, cat = s.cat; cat.visible = true;
  cat.position.set(at[0], at[1], at[2]); cat.rotation.set(0, rad(f), 0); cat.scale.setScalar(k);
  N.body.position.set(0, 0.2 + sin(c.T * 3.2) * 0.004, 0);
  N.head.rotation.set(rad(pitch), rad(look), rad(4 * sin(c.T * 1.3)));
  N.tail.rotation.set(rad(-10), rad(22 * sin(c.T * 2.1) * tailWag), 0);
  for (const l of N.legs) l.rotation.set(0, 0, 0);
  for (const w of N.eyeW) w.scale.set(1, glare ? 0.45 : 1, 1);
  for (const p of N.pupils) p.scale.set(glare ? 0.7 : 1, glare ? 0.45 : 1, 1);
}

// ---- episode props
export function setup(s) {
  setupSeries(s);
  // the chewed TV remote (on Dottie's bed, next to Duchess)
  const rm = s.remote = s.prim('group', [], { pos: [-1.2, 0.535, -0.68], rot: [0, 0.5, 0] });
  s.prim('box', [0.055, 0.022, 0.17], { color: '#24262d', rough: 0.5, parent: rm });
  [['#e04848', 0.05], ['#4aa3ff', 0.01], ['#f2c84b', -0.025], ['#9aa0aa', -0.055]].forEach(([col, z]) => s.prim('cyl', [0.009, 0.009, 0.008], { color: col, rough: 0.4, parent: rm, pos: [0, 0.013, z] }));
  for (let k = 0; k < 4; k++) s.prim('sphere', [0.012], { color: '#0d0e12', rough: 1, parent: rm, pos: [0.024 - k * 0.016, 0.006, 0.084] });   // tooth marks
  // the puppy blanket in the closet
  s.prim('box', [0.42, 0.03, 0.46], { color: '#6a8fd0', rough: 1, parent: s.locs.bed.root, pos: [1.8, 0.095, -0.92] });
  // kitchen: tablecloth (front + left end panels; the right end panel lifts), plates, meatballs, the gold-star chart
  const K = s.locs.kitchen.root, cloth = '#d8574d';
  s.prim('box', [1.32, 0.012, 0.92], { color: cloth, rough: 0.95, parent: K, pos: [-0.55, 0.632, 0.45] });
  s.prim('box', [1.32, 0.32, 0.012], { color: cloth, rough: 0.95, parent: K, pos: [-0.55, 0.475, 0.912] });
  s.clothEnd = s.prim('group', [], { parent: K, pos: [0.106, 0.632, 0.45] });
  s.prim('box', [0.012, 0.32, 0.92], { color: cloth, rough: 0.95, parent: s.clothEnd, pos: [0, -0.158, 0] });
  const plate = (x, z) => { s.prim('cyl', [0.11, 0.09, 0.016], { color: '#f4f1ea', rough: 0.3, parent: K, pos: [x, 0.646, z] });
    for (let i = 0; i < 3; i++) s.prim('sphere', [0.026], { color: '#7a3b22', rough: 0.8, parent: K, pos: [x - 0.03 + i * 0.03, 0.668, z + (i % 2) * 0.03] }); };
  plate(DS[0], 0.25); plate(BS[0], 0.25);
  s.meatball = s.prim('sphere', [0.026], { color: '#7a3b22', rough: 0.8 });
  s.chart = s.prim('group', [], { parent: K, pos: [1.6, 0.98, -1.372] });
  s.label(s.chart, [], { w: 0.42, h: 0.5, bg: '#fff8e6', px: 600, draw: (g, cv) => {
    g.fillStyle = '#e8a516'; g.font = 'bold 74px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillText('GOLD STARS', cv.width / 2, 86);
    g.strokeStyle = '#d9c9a3'; g.lineWidth = 4;
    for (let i = 0; i < 20; i++) { const x = 60 + (i % 5) * 120, y = 160 + Math.floor(i / 5) * 120; g.strokeRect(x - 45, y - 45, 90, 90); }
    g.fillStyle = '#3a2f20'; g.font = 'bold 60px "DejaVu Sans", sans-serif'; g.fillText('0 / 20', cv.width / 2, cv.height - 22);
  } });
  s.fridgeLight = s.addLight('point', { color: '#fff1d6', distance: 1.2, pos: [1.6, 1.2, -0.6] });
}

// ---- beat order + per-frame defaults
const ORDER = ['rc1', 'rc2', 'rc3', 'shh', 'yip', 'nobark', 'dog', 'threat', 'duchess', 'know', 'dinner',
  'remember', 'course', 'arf', 'what', 'tummy', 'notbark', 'gurgle', 'worse', 'under', 'lift', 'justcat', 'lap', 'whatdog', 'room', 'unfair', 'stars', 'easy', 'saw', 'follow'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const LOC = id => I[id] <= I.rc2 ? 'yard' : I[id] <= I.dinner ? 'bed' : 'kitchen';
export function base(s, c) {
  const i = I[c.id], loc = LOC(c.id);
  s.pup.root.visible = false; s.pupH.root.visible = false; s.cat.visible = false; s.meatball.visible = false;
  s.bean.group.visible = loc !== 'yard' && i >= I.dog; s.mom.group.visible = loc === 'kitchen' || c.id === 'rc2'; s.dottie.group.visible = true;
  s.remote.visible = loc === 'bed';
  if (loc === 'bed') {
    const L = s.locs.bed; L.obj('ClosetDoorR_Pivot').rotation.y = rad(100) * (i > I.shh ? 1 : 0.35); L.obj('ClosetDoorL_Pivot').rotation.y = 0;
    L.obj('BedroomDoor_Pivot').rotation.y = -rad(105) * (i >= I.dog ? 1 : 0);
    s.pupLight.intensity = 1.6; s.pupLight.position.set(1.15, 0.65, -0.75); s.pupLight.distance = 1.4;
    catPose(s, c, { at: CAT_BED, f: 60, k: 0.95, pitch: 20, look: 0, tailWag: 0.6 });
  }
  if (loc === 'kitchen') {
    const L = s.locs.kitchen; for (const n of ['Chair2', 'Chair3', 'FruitBowl', 'Banana', 'Fruit0', 'Fruit1', 'Fruit2', 'Fruit3']) { const o = L.obj(n); if (o) o.visible = false; }
    L.obj('KitchenDoor_Pivot').rotation.y = -rad(100) * (i >= I.unfair ? 1 : 0);
    s.chart.visible = i >= I.stars; s.fridgeLight.intensity = i >= I.stars ? 0.15 : 0;
    s.clothEnd.rotation.set(0, 0, 0);
    // default seating
    s.dottie.at(DS[0], DS[1], 0, DSY).sit().pose({ armL: [30, 8, 0], armR: [30, 8, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    s.bean.at(BS[0], BS[1], 0, BSY).sit().pose({ armL: [30, 8, 0], armR: [30, 8, 0] }).expr({ eyes: 'open', brows: 'neutral', mouth: 'flat' });
    s.mom.at(MK[0], MK[1], FMK).pose(HIPS).expr({ eyes: 'open', brows: 'neutral', mouth: 'smile' });
  }
}
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
const beanAt = (s, p, f, y = 0) => { s.bean.group.visible = true; return s.bean.at(p[0], p[1], f, y); };

// ---- camera setups
// yard
const hedgeCam = { pos: [2.3, 0.45, 2.6], look: [1.8, 0.25, 1.45], fov: 40, focus: [1.8, 0.25, 1.45] };
const scoopCam = { pos: [2.6, 0.85, 3.3], look: [1.5, 0.45, 1.6], fov: 46, focus: 'dottie' };
const porchCam = { pos: [1.15, 1.0, 2.7], look: [0.15, 0.95, 0.45], fov: 44, focus: 'mom' };
const momDoorCam = { pos: [-0.2, 1.38, 1.95], look: [0.0, 1.3, 0.12], fov: 40, focus: 'mom' };
// bedroom
const pullOut = { pos: [0.2, 0.73, -0.96], look: RECAP_END.look, dolly: [-1.5, 0.34, 0.02], fov: RECAP_END.fov, focus: [1.45, 0.4, -0.75] };   // starts exactly at RECAP_END
const pupCU = { pos: [1.08, 0.42, -0.62], look: [1.62, 0.27, -0.88], fov: 42, focus: [1.6, 0.27, -0.88] };
const DF = faceTo(DB, PUP_CLOSET);
const dotKneelCU = { ...frontCam(DB, DF, 1.0, 0.74, 0.6, -40, 44), focus: 'dottie' };
const dotStandCU = f => frontCam(DB, f, 1.4, 0.98, 0.84, -25, 44, { focus: 'dottie' });
const beanDoorCam = { ...frontCam(BDOOR, faceTo(BDOOR, DB), 1.0, 0.85, 0.68, 20, 42), focus: 'bean' };
const catBedCam = { pos: [-0.75, 0.82, -0.35], look: [-1.32, 0.62, -0.82], fov: 42, focus: [-1.35, 0.65, -0.85] };
const hoodSideCam = { ...frontCam(DB, DF, 1.15, 0.98, 0.7, -125, 48), focus: 'dottie' };
// kitchen
const kidsCam = { pos: [-0.55, 1.0, 1.75], look: [-0.55, 0.78, -0.2], fov: 40, focus: [-0.55, 0.85, -0.17] };
const momCam = { ...frontCam(MK, FMK, 1.85, 1.2, 1.12, 25, 42), focus: 'mom' };
const momCU = { ...frontCam(MK, FMK, 1.55, 1.22, 1.16, 15, 40), focus: 'mom' };
const dotCU = { ...frontCam(DS, 0, 1.25, 0.94, 0.84, -18, 42), focus: 'dottie' };
const beanCU = { ...frontCam(BS, 0, 1.2, 0.88, 0.78, 18, 42), focus: 'bean' };
const underCam = { pos: [-0.36, 0.49, 0.3], look: [-0.85, 0.47, 0.06], fov: 50, focus: [-0.85, 0.47, 0.06] };
const sideCam = { pos: [-1.65, 1.0, 0.55], look: [-0.85, 0.65, -0.15], fov: 46, focus: 'dottie' };
const povCam = { pos: [0.4, 0.27, 0.45], look: [-0.3, 0.18, 0.47], fov: 52, focus: [-0.2, 0.25, 0.5] };
const wideK = { pos: [0.2, 1.45, -1.35], look: [-1.3, 0.55, 0.2], fov: 50, focus: [-1.2, 0.6, -0.2] };
const fridgeCam = { pos: [1.9, 1.15, 0.3], look: [1.3, 1.0, -1.3], fov: 46, focus: 'mom' };
const chartCU = { pos: [1.75, 1.0, -0.72], look: [1.6, 0.98, -1.37], fov: 40, focus: [1.6, 0.98, -1.37] };

// ---- the recap (rc1-rc3): exported so every later episode opens on it
export const recapBeats = [
  // RC1 ─ frame 1: Waffles pokes his head out of the snowy hedge. Bean (VO): "My sister found a PUPPY in our yard." -> Dottie scoops him up
  { id: 'rc1', line: 'L01', loc: 'yard', music: 'theme', pad: [0.07, 0.35], cutAt: ['w:puppy+0.3'],
    shots: [{ ...hedgeCam, dolly: [-0.12, -0.02, -0.12] }, scoopCam],
    sfx: [{ at: 0.05, name: 'file', file: 'audio/sfx/whimper.mp3', gain: 0.35 }, { at: 'w:puppy', name: 'sparkle', gain: 0.35 }, { at: 'w:puppy+0.45', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const p = c.w('puppy'), out = easeOut(seg(c.t, 0, 0.6)), lift = smooth(seg(c.t, p + 0.35, p + 0.95));
      const f = faceTo(DY, PUP_HEDGE), reach = smooth(seg(c.t, p - 0.2, p + 0.35));
      const d = s.dottie.at(DY[0], DY[1], f).pose({ torso: [lerp(10, 38, reach) * (1 - lift) + 6 * lift, 0, 0], armL: [lerp(20, 70, reach), 12 - 4 * lift, 0], armR: [lerp(20, 70, reach), 12 - 4 * lift, 0], head: [lerp(-10, 20, reach) * (1 - lift), 0, 0], legL: 18 * reach * (1 - lift), legR: 18 * reach * (1 - lift) })
        .expr(lift > 0.3 ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.4 } : { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.4] });
      const ground = [PUP_HEDGE[0], 0, lerp(PUP_HEDGE[1] - 0.22, PUP_HEDGE[1], out)], hug = fwdPt(DY, f, 0.3, 0.46);
      pup(s.pup, c, { at: mix3(ground, hug, lift), f: lift > 0.5 ? f : lerp(0, f + 180, reach * 0.3), k: 0.72, sit: lift > 0 ? 0 : 0.6, wag: 1, ears: 0.5, pitch: lift > 0.5 ? 0 : 10, tongue: c.t > 0.7 ? 1 : 0, shiver: 1 - out });
    } },
  // RC2 ─ porch: Mom in the doorway wags her finger; Dottie (back to us) hides Waffles behind her back. "But Mom says we can NEVER have pets."
  { id: 'rc2', line: 'L02', loc: 'yard', pad: [0.05, 0.25], cutAt: ['w:never-0.05'],
    shots: [porchCam, momDoorCam],
    sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:never', name: 'tick', gain: 0.5 }],
    act(s, c) {
      s.locs.yard.obj('FrontDoor_Pivot').rotation.y = -rad(105); s.locs.yard.obj('XmasWreath').visible = false;
      const wag = sin(c.T * 13) * 14;
      momAt(s, MDOOR_Y, 0); s.mom.at(MDOOR_Y[0], MDOOR_Y[1], 0, 0.18).pose({ armL: [-8, 30, 0], armR: [112, -12 + wag, 0], head: [-14, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'frown', look: [0, -0.5] });
      s.dottie.at(DPORCH[0], DPORCH[1], 180, 0.18).pose({ armL: [-38, 14, 0], armR: [-38, 14, 0], head: [16, 0, 4 * sin(c.T * 3)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      pup(s.pup, c, { at: fwdPt(DPORCH, 180, -0.21, 0.18 + 0.36), f: 0, k: 0.62, sit: 1, wag: 1.2, ears: 0.4, pitch: 6, tongue: 1 });
    } },
  // RC3 ─ one push into Dottie's closet: the door is cracked open and Waffles peeks out. "So she hid it... in her CLOSET."  (ends on RECAP_END)
  { id: 'rc3', line: 'L03', loc: 'bed', pad: [0.05, 0.4], cuts: 1,
    shots: [{ ...RECAP_PUSH, look: RECAP_END.look, fov: RECAP_END.fov, focus: [1.6, 0.27, -0.88] }],
    sfx: [{ at: 0.1, name: 'creak', gain: 0.35 }, { at: 'w:closet', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      s.dottie.at(DB[0], DB[1], DF).pose(kneel(1, s.dottie)).pose({ armL: [20, 10, 0], armR: [20, 10, 0] });    // out of frame (same mark as the next beat)
      const peek = easeOut(seg(c.t, 0.25, 1.2));
      pup(s.pup, c, { at: [lerp(1.84, PUP_CLOSET[0], peek), PUP_CLOSET[1], PUP_CLOSET[2]], f: -100, k: 0.7, sit: 1, wag: peek, ears: 0.3 + 0.4 * peek, tilt: c.t > c.w('closet') ? 14 : 0, tongue: c.t > c.w('closet') ? 1 : 0 });
    } },
];

export const beats = [
  ...recapBeats,
  // 4 ─ match-move out of the closet: Dottie flings the door open, kneels to Waffles: "Shh! Your name is WAFFLES. Be SUPER quiet."
  { id: 'shh', line: 'L04', pad: [0.05, 0.2], cutAt: ['w:waffles-0.05', 'w:be-0.05'],
    shots: [pullOut, dotKneelCU, pupCU],
    sfx: [{ at: 0.15, name: 'whoosh', gain: 0.4 }, { at: 'w:waffles', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      s.locs.bed.obj('ClosetDoorR_Pivot').rotation.y = rad(100) * lerp(0.35, 1, easeOut(seg(c.t, 0.1, 0.5)));
      const shh = c.t < c.w('your'), boop = pulse(c.t, c.w('waffles'), 0.4);
      s.dottie.at(DB[0], DB[1], DF).pose(kneel(1, s.dottie)).pose({ armL: [shh ? 130 : 40, shh ? -10 : 14, 0], armR: [lerp(30, 62, boop), 10, 0], head: [6, 0, 6 * sin(c.T * 2)], torso: [10, 0, 0] })
        .expr(shh ? { eyes: 'wide', brows: 'worried', mouth: 'whisper', look: [0.2, -0.2] } : c.t > c.w('super') ? { eyes: 'squint', brows: 'worried', mouth: 'whisper' } : { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 });
      const ease = smooth(seg(c.t, 0.15, 0.75));   // continue from the recap's last pose (no pop at the join)
      pup(s.pup, c, { at: PUP_CLOSET, f: lerp(-100, -63, ease), k: 0.7, sit: 1, wag: 1 + 0.4 * ease, ears: lerp(0.7, 0.5, ease), tilt: c.t > c.w('waffles') ? 18 : lerp(14, 0, ease), pitch: 12 * ease, tongue: 1 });
    } },
  // 5 ─ YIP! Waffles barks right in her face
  { id: 'yip', dur: 0.85, music: 'stop',
    shots: [{ ...pupCU, pos: [1.22, 0.36, -0.7], fov: 36, shake: 0.4 }],
    sfx: [{ at: 0.08, name: 'file', file: 'audio/sfx/bark1.mp3', gain: 0.9 }],
    act(s, c) {
      s.dottie.at(DB[0], DB[1], DF).pose(kneel(1, s.dottie)).pose({ armL: [60, 20, 0], armR: [60, 20, 0], torso: [-8, 0, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
      pup(s.pup, c, { at: PUP_CLOSET, f: -63, k: 0.7, sit: 1, wag: 2, ears: 1, pitch: 22, bark: pulse(c.t, 0.08, 0.35) });
    } },
  // 6 ─ "No! NO barking!" (finger wag) ... the bedroom door creaks open behind her
  { id: 'nobark', line: 'L05', music: 'theme', pad: [0.05, 0.4], cutAt: ['w:barking-0.35'],
    shots: [dotKneelCU, pupCU],
    sfx: [{ at: -0.35, name: 'creak', gain: 0.55 }],
    act(s, c) {
      const wag = sin(c.T * 14) * 16, hear = c.t > c.dur - 0.35;
      s.dottie.at(DB[0], DB[1], DF).pose(kneel(1, s.dottie)).pose({ armL: [30, 14, 0], armR: [95, -8 + wag, 0], head: [hear ? 0 : 6, hear ? 40 : 0, 0], torso: [8, 0, 0] })
        .expr(hear ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } : { eyes: 'angry', brows: 'angry', mouth: 'whisper' });
      pup(s.pup, c, { at: PUP_CLOSET, f: -63, k: 0.7, sit: 1, wag: 0.3, ears: -0.4, pitch: -6, tilt: -10 });
      s.locs.bed.obj('BedroomDoor_Pivot').rotation.y = -rad(105) * smooth(seg(c.t, c.dur - 0.4, c.dur));
    } },
  // 7 ─ Bean in the doorway: "Dottie... is that a DOG?!"
  { id: 'dog', line: 'L06', pad: [0.05, 0.2], cutAt: ['w:dog-0.05'],
    shots: [beanDoorCam, { ...pupCU, look: [1.62, 0.3, -0.88] }],
    sfx: [{ at: 'w:dog', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('dog') - 0.2, c.w('dog')));
      beanAt(s, BDOOR, faceTo(BDOOR, DB)).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 85, pt), lerp(30, 0, pt), 0], head: [4, 0, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: c.t > c.w('dog') ? 'scream' : 'o' });
      s.dottie.at(DB[0], DB[1], lerp(DF, faceTo(DB, BDOOR), smooth(seg(c.t, 0, 0.4)))).pose(kneel(1, s.dottie)).pose({ armL: [-8, 40, 0], armR: [-8, 40, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      pup(s.pup, c, { at: PUP_CLOSET, f: -40, k: 0.7, sit: 1, wag: 1.6, ears: 0.6, tongue: 1, yaw: 25 });
    } },
  // 8 ─ Dottie stands, smirks: "Tell Mom, and I'll say YOU broke the remote."  (points at the chewed remote on her bed)
  { id: 'threat', line: 'L07', pad: [0.05, 0.2], cutAt: ['w:and-0.05', 'w:remote-0.1'],
    shots: [dotStandCU(faceTo(DB, BDOOR)), { ...catBedCam, look: [-1.22, 0.56, -0.7], focus: [-1.2, 0.56, -0.68] }, dotStandCU(faceTo(DB, BDOOR))],
    sfx: [{ at: 'w:you', name: 'tick', gain: 0.45 }],
    act(s, c) {
      const up = smooth(seg(c.t, 0, 0.35)), f = faceTo(DB, BDOOR), pt = backOut(seg(c.t, c.w('remote') - 0.4, c.w('remote') - 0.2));
      s.dottie.at(DB[0], DB[1], f).pose(kneel(1 - up, s.dottie)).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, pt), lerp(30, 0, pt), 0], head: [6, 0, 6], torso: [0, 0, 0] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.2, 0] });
      beanAt(s, BDOOR, faceTo(BDOOR, DB)).pose(HIPS).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
      pup(s.pup, c, { at: PUP_CLOSET, f: -63, k: 0.7, sit: 1, wag: 1, tongue: 1 });
    } },
  // 9 ─ cut to the real culprit: Duchess on the bed, gnawing the remote. Bean: "That was DUCHESS!"
  { id: 'duchess', line: 'L08', pad: [0.05, 0.15], cutAt: ['w:duchess-0.05'],
    shots: [beanDoorCam, catBedCam],
    sfx: [{ at: 0.15, name: 'chomp', gain: 0.35 }, { at: 0.45, name: 'chomp', gain: 0.35 }, { at: 'w:duchess', name: 'meow', gain: 0.4 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('duchess') - 0.2, c.w('duchess')));
      catPose(s, c, { at: CAT_BED, f: 60, k: 0.95, pitch: c.t < c.w('duchess') ? 28 + 6 * sin(c.T * 16) : -4, look: c.t < c.w('duchess') ? 0 : -50, glare: c.t > c.w('duchess') });
      beanAt(s, BDOOR, faceTo(BDOOR, DB) + 30 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 88, pt), 0, 0], head: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream' });
      s.dottie.at(DB[0], DB[1], faceTo(DB, BDOOR)).pose(HIPS).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      pup(s.pup, c, { at: PUP_CLOSET, f: -63, k: 0.7, sit: 1, wag: 1 });
    } },
  // 10 ─ Dottie, arms folded: "Mom doesn't know that."
  { id: 'know', line: 'L09', pad: [0.05, 0.2],
    shots: [dotStandCU(faceTo(DB, BDOOR))],
    sfx: [{ at: 'w:know', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      s.dottie.at(DB[0], DB[1], faceTo(DB, BDOOR)).pose({ armL: [62, -40, 0], armR: [62, -40, 0], head: [8, 0, 10 * sin(c.t * 2.5)] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.3, 0] });
      beanAt(s, BDOOR, faceTo(BDOOR, DB)).pose(HIPS).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      pup(s.pup, c, { at: PUP_CLOSET, f: -63, k: 0.7, sit: 1, wag: 1 });
    } },
  // 11 ─ Mom (off): "Kids! DINNER!"  Dottie stuffs Waffles into her hood
  { id: 'dinner', line: 'L10', pad: [0.05, 0.45], cutAt: ['w:dinner-0.05'],
    shots: [{ ...dotStandCU(faceTo(DB, BDOOR)), fov: 34 }, hoodSideCam],
    sfx: [{ at: 'w:dinner+0.2', name: 'whoosh', gain: 0.5 }, { at: 'w:dinner+0.75', name: 'squish', gain: 0.4 }],
    act(s, c) {
      const d0 = c.w('dinner'), grab = smooth(seg(c.t, d0 - 0.05, d0 + 0.3)), over = easeInOut(seg(c.t, d0 + 0.3, d0 + 0.8)), f = lerp(faceTo(DB, BDOOR), DF, smooth(seg(c.t, d0 - 0.4, d0)));
      const d = s.dottie.at(DB[0], DB[1], f).pose({ armL: [lerp(20, 70, grab) + 90 * over, 10, 0], armR: [lerp(20, 70, grab) + 90 * over, 10, 0], torso: [18 * grab * (1 - over), 0, 0], head: [6, 0, 0] })
        .expr(c.t < d0 ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.6, 0] } : { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      if (over < 1) {
        const hp = d.headPos(), hood = [hp.x - sin(rad(f)) * 0.33, hp.y - 0.08, hp.z - cos(rad(f)) * 0.33];
        const from = grab < 1 ? mix3(PUP_CLOSET, fwdPt(DB, f, 0.25, 0.45), grab) : fwdPt(DB, f, 0.25, 0.45);
        const arc = mix3(from, hood, over); arc[1] += sin(over * PI) * 0.42;
        pup(s.pup, c, { at: over > 0 ? arc : from, f, k: 0.62, sit: 1, wag: 2, ears: 0.8, tongue: 1 });
      } else hoodPup(s, c, 1 - smooth(seg(c.t, d0 + 0.8, d0 + 1.15)));
      beanAt(s, BDOOR, faceTo(BDOOR, DB) + 140 * smooth(seg(c.t, d0, d0 + 0.5))).pose({ ...HIPS, ...(c.t > d0 + 0.2 ? walk(c, 1) : {}) }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
    } },

  // ─────────────── KITCHEN ───────────────
  // 12 ─ Mom at the head of the table: "Remember. NO pets in this house. Not even a FISH."  (Dottie's hood: lumpy)
  { id: 'remember', line: 'L11', pad: [0.15, 0.2], cutAt: ['w:no-0.05', 'w:not-0.05'],
    shots: [momCam, kidsCam, momCU],
    sfx: [{ at: 0.0, name: 'clink', gain: 0.4 }, { at: 'w:fish', name: 'blip', gain: 0.4 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('no') - 0.2, c.w('no'))), wag = c.t > c.w('no') ? sin(c.T * 12) * 12 : 0;
      momAt(s, MK, FMK).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 100, pt), -10 + wag, 0], head: [-12, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'frown', look: [0, -0.5] });
      s.dottie.pose({ head: [4, yawTo(DS, 0, MK) * 0.7, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.3 });
      s.bean.pose({ head: [8, -40, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0] });
      hoodPup(s, c, 0);
    } },
  // 13 ─ "Of course, Mommy. No pets."  Under the table: Waffles on her lap, gobbling the meatball she sneaks him
  { id: 'course', line: 'L12', pad: [0.05, 0.15], cutAt: ['w:no-0.05'],
    shots: [dotCU, underCam],
    sfx: [{ at: 'w:no+0.25', name: 'chomp', gain: 0.4 }, { at: 'w:no+0.6', name: 'chomp', gain: 0.4 }],
    act(s, c) {
      const feed = c.t > c.w('no') - 0.1;
      s.dottie.pose({ armL: feed ? [55, -10, 0] : [30, 8, 0], head: [4, yawTo(DS, 0, MK) * 0.6, 8] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 });
      s.bean.pose({ head: [10, -30, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0.2] });
      momAt(s, MK, FMK).pose(HIPS).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const chew = c.t > c.w('no') + 0.2 ? Math.abs(sin(c.T * 18)) * 0.6 : 0;
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 1.5, bark: chew, pitch: 14, ears: 0.4 });
      if (feed && c.t < c.w('no') + 0.3) { s.meatball.visible = true; s.meatball.position.set(LAP[0] + 0.02, LAP[1] + 0.2, LAP[2] + 0.12); }
    } },
  // 14 ─ ARF! ARF!  (music stops dead)
  { id: 'arf', dur: 1.0, music: 'stop',
    shots: [{ ...underCam, shake: 0.5 }],
    sfx: [{ at: 0.08, name: 'file', file: 'audio/sfx/bark1.mp3', gain: 0.95 }, { at: 0.45, name: 'file', file: 'audio/sfx/bark1.mp3', gain: 0.95 }],
    act(s, c) {
      s.dottie.pose({ armL: [60, -10, 0], armR: [60, -10, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 2, ears: 1, pitch: 25, bark: Math.max(pulse(c.t, 0.08, 0.3), pulse(c.t, 0.45, 0.3)) });
    } },
  // 15 ─ [REHOOK] Mom freezes, fork in the air: "...What was THAT?"
  { id: 'what', line: 'L13', pad: [0.3, 0.3],
    shots: [{ ...momCU, dolly: [0.12, 0, -0.05] }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.45 }, { at: 'w:that', name: 'sting', gain: 0.45 }],
    act(s, c) {
      momAt(s, MK, FMK).pose({ armL: [-8, 30, 0], armR: [70, -20, 0], head: [-6, yawTo(MK, FMK, DS) * 0.4, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'raised', mouth: 'flat', look: [-0.3, -0.4] });
      s.dottie.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 1, pitch: 10, tongue: 1 });
    } },
  // 16 ─ Dottie points at Bean: "Bean's TUMMY. He's SO hungry."
  { id: 'tummy', line: 'L14', music: 'theme', pad: [0.05, 0.15], cutAt: ['w:hes-0.05'],
    shots: [dotCU, beanCU],
    sfx: [{ at: 'w:tummy', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.25));
      s.dottie.pose({ armR: [lerp(30, 70, pt), lerp(8, -40, pt), 0], armL: [55, -10, 0], head: [6, 20, 8] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [0.6, 0] });
      s.bean.pose({ head: [6, 40, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [0.6, 0] });
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 1, pitch: 10, tongue: 1 });
    } },
  // 17 ─ Bean: "My tummy doesn't BARK!"
  { id: 'notbark', line: 'L15', pad: [0.05, 0.15],
    shots: [{ ...beanCU, fov: 34, shake: 0.15 }],
    sfx: [{ at: 'w:bark', name: 'tick', gain: 0.4 }],
    act(s, c) {
      s.bean.pose({ armL: [100, 30, 0], armR: [100, 30, 0], head: [6, 30, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.6, 0] });
      s.dottie.expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 1, pitch: 10, tongue: 1 });
    } },
  // 18 ─ ...and right on cue his tummy GURGLES. Bean looks down at it, betrayed.
  { id: 'gurgle', dur: 1.35,
    shots: [{ ...beanCU, dolly: [0, 0, -0.1] }],
    sfx: [{ at: 0.08, name: 'gurgle', gain: 0.85 }],
    act(s, c) {
      const look = smooth(seg(c.t, 0.15, 0.45));
      s.bean.pose({ armL: [40, 0, 0], armR: [40, 0, 0], head: [-24 * look, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [0, -0.8 * look] });
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 1, pitch: 10 });
    } },
  // 19 ─ Dottie, oh-so-concerned, pats his head: "See? It's getting WORSE."
  { id: 'worse', line: 'L16', pad: [0.05, 0.2],
    shots: [kidsCam],
    sfx: [{ at: 'w:worse', name: 'wah', gain: 0.35 }],
    act(s, c) {
      const pat = c.t > c.w('its') ? Math.abs(sin(c.T * 9)) : 0;
      s.dottie.pose({ armR: [110 + 10 * pat, -55, 0], head: [6, 20, 10] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'frown', look: [0.5, 0] });
      s.bean.pose({ head: [6 + 4 * pat, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      momAt(s, MK, FMK).pose(HIPS).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
      pup(s.pup, c, { at: LAP, f: 0, k: 0.5, sit: 1, wag: 1, pitch: 10, tongue: 1 });
    } },
  // 20 ─ Mom: "Hmm. It came from UNDER the table."  Side shot: Dottie whisks Waffles up into her hood
  { id: 'under', line: 'L17', pad: [0.05, 0.15], cutAt: ['w:it-0.05', 'w:under+0.1'],
    shots: [momCU, sideCam, { ...momCam, dolly: [0.1, -0.05, 0] }],
    sfx: [{ at: 'w:it+0.05', name: 'whoosh', gain: 0.5 }, { at: 'w:came+0.3', name: 'squish', gain: 0.35 }],
    act(s, c) {
      const bend = smooth(seg(c.t, c.w('under'), c.dur));
      momAt(s, MK, FMK).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], torso: [24 * bend, 0, 0], head: [-6 + 20 * bend, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0, 0.4] });
      const i0 = c.w('it'), up = easeInOut(seg(c.t, i0, i0 + 0.5));
      s.dottie.pose({ armL: [lerp(50, 165, up), -10, 0], armR: [lerp(50, 165, up), -10, 0], head: [up > 0 && up < 1 ? -10 : 4, 0, 0] }).expr(up < 1 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
      if (up < 1) { const hp = s.dottie.headPos(); const arc = mix3(LAP, [hp.x, hp.y - 0.08, hp.z - 0.34], up); arc[1] += sin(up * PI) * 0.45; arc[2] += sin(up * PI) * 0.12; pup(s.pup, c, { at: arc, f: 0, k: 0.5, sit: 1, wag: 1.5, ears: 0.6 }); }
      else hoodPup(s, c, 1 - smooth(seg(c.t, i0 + 0.5, i0 + 0.8)));
    } },
  // 21 ─ Mom lifts the cloth (music stops)... POV under the table: only Duchess, glaring
  { id: 'lift', dur: 1.7, music: 'stop', cutAt: [0.75],
    shots: [{ ...frontCam(MK, FMK, 1.9, 1.0, 0.8, 70, 46), focus: 'mom' }, povCam],
    sfx: [{ at: 0.1, name: 'slide', gain: 0.4 }, { at: 0.85, name: 'meow', gain: 0.6 }],
    act(s, c) {
      const lift = smooth(seg(c.t, 0.1, 0.6));
      momAt(s, MK, FMK).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 55, lift), 0, 0], torso: [24 + 26 * lift, 0, 0], head: [14, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      s.clothEnd.rotation.set(0, 0, 1.3 * lift);
      s.dottie.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      catPose(s, c, { at: CAT_UNDER, f: 90, k: 0.95, glare: c.t > 0.8, pitch: -10, look: 0 });
      hoodPup(s, c, 0);
    } },
  // 22 ─ Mom straightens up, relieved: "It's just Duchess."
  { id: 'justcat', line: 'L18', music: 'theme', pad: [0.05, 0.2], cuts: 1,
    shots: [momCU],
    sfx: [{ at: 'w:duchess', name: 'ding', gain: 0.3 }],
    act(s, c) {
      const up = smooth(seg(c.t, 0, 0.4));
      momAt(s, MK, FMK).pose({ ...HIPS, torso: [30 * (1 - up), 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      s.dottie.expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      s.bean.pose({ head: [6, -40, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.6, 0] });
      catPose(s, c, { at: CAT_UNDER, f: 90, k: 0.95, glare: true });
      hoodPup(s, c, 0);
    } },
  // 23 ─ Bean jumps up, points: "No! Dottie has a DOG! On her LAP!"  -> her lap: empty hands, innocent smile
  { id: 'lap', line: 'L19', pad: [0.05, 0.15], cutAt: ['w:dottie-0.05', 'w:her-0.05'],
    shots: [{ ...beanCU, pos: [beanCU.pos[0], 1.0, beanCU.pos[2]], look: [BS[0], 0.92, BS[1]] }, kidsCam, dotCU],
    sfx: [{ at: 'w:dog', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.25));
      beanAt(s, [BS[0], BS[1] - 0.05], -20, BSY + 0.06).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 88, pt), lerp(30, -30, pt), 0], head: [6, -30, 0], legL: 60, legR: 60 }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.6, 0] });
      const show = c.t > c.w('lap') - 0.1;
      s.dottie.pose({ armL: show ? [70, 30, 0] : [30, 8, 0], armR: show ? [70, 30, 0] : [30, 8, 0], head: [4, 0, 8] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.3 });
      hoodPup(s, c, 0);
    } },
  // 24 ─ Dottie stands, arms wide: "What dog?"  -> reverse: Waffles in her hood, licking her ear
  { id: 'whatdog', line: 'L20', pad: [0.05, 1.25], cutAt: ['w:dog+0.45'],
    shots: [{ ...frontCam(DSTAND, 20, 1.0, 0.98, 0.86, 0, 44), focus: 'dottie' }, { pos: [-1.7, 1.0, -0.85], look: [-1.45, 0.78, 0.05], fov: 46, focus: [-1.45, 0.8, 0.0] }],
    sfx: [{ at: 'w:dog+0.6', name: 'squish', gain: 0.3 }, { at: 'w:dog+0.95', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      s.dottie.at(DSTAND[0], DSTAND[1], 20).pose({ armL: [60, 70, 0], armR: [60, 70, 0], head: [4, 0, 10 * sin(c.t * 2)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.3 });
      const peek = smooth(seg(c.t, c.w('dog') + 0.5, c.w('dog') + 0.8));
      hoodPup(s, c, peek, { yaw: 160, tilt: -10, tongue: peek > 0.5 ? 1 : 0, pitch: 18 });
      s.bean.at(BS[0], BS[1], 0, BSY).sit().pose({ armL: [30, 8, 0], armR: [30, 8, 0], head: [6, -40, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
    } },
  // 25 ─ Mom points at Bean: "Blaming the CAT? Go to your ROOM."
  { id: 'room', line: 'L21', pad: [0.05, 0.15], cutAt: ['w:go-0.05'],
    shots: [momCU, beanCU],
    sfx: [{ at: 'w:room', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('go') - 0.2, c.w('go')));
      momAt(s, MK, FMK).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 95, pt), lerp(30, 20, pt), 0], head: [-8, yawTo(MK, FMK, BS) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      s.dottie.at(DSTAND[0], DSTAND[1], 20).pose(HIPS).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      s.bean.expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [0.6, 0] });
      hoodPup(s, c, 0);
    } },
  // 26 ─ Bean stomps out: "(groan) UGH! So UNFAIR!"  Dottie waves bye-bye
  { id: 'unfair', line: 'L22', pad: [0.05, 0.2],
    shots: [wideK],
    sfx: [{ at: 0.3, name: 'step', gain: 0.5 }, { at: 0.7, name: 'step', gain: 0.5 }, { at: 1.1, name: 'step', gain: 0.5 }, { at: 'w:unfair+0.5', name: 'doorslam', gain: 0.5 }],
    act(s, c) {
      const path = [[BS[0], -0.72], [-1.75, -0.72], BDOOR_K], u = smooth(seg(c.t, 0.15, c.dur - 0.3)), a = Math.min(1, u * 1.6), b = Math.max(0, (u - 0.62) / 0.38);
      const P = b > 0 ? mix2(path[1], path[2], b) : mix2(path[0], path[1], a), f = b > 0 ? faceTo(path[1], path[2]) : -90;
      beanAt(s, P, f).pose({ armL: [-20, 20, 0], armR: [-20, 20, 0], head: [-10, 0, 0], ...(u > 0 && u < 1 ? walk(c, 1.2, 12) : {}) }).expr({ eyes: 'angry', brows: 'angry', mouth: c.t > c.w('ugh') - 0.1 ? 'scream' : 'frown' });
      const wave = sin(c.T * 12) * 25;
      s.dottie.at(DSTAND[0], DSTAND[1], faceTo(DSTAND, P)).pose({ armL: [-8, 30, 0], armR: [130, 10 + wave, 0], head: [6, 0, 10] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      hoodPup(s, c, 0);
      momAt(s, MK, faceTo(MK, P)).pose(HIPS).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
    } },
  // 27 ─ Mom sticks a chart on the fridge: "Dottie, sweetie. 20 gold stars... and we'll TALK about a pet."  (GOLD STARS 0/20)
  { id: 'stars', line: 'L23', music: 'finale', pad: [0.05, 0.15], cutAt: ['w:20-0.05', 'w:talk-0.05'],
    shots: [fridgeCam, { ...frontCam(DFR, faceTo(DFR, MFR), 1.0, 0.98, 0.86, -50, 42), focus: 'dottie' }, chartCU],
    sfx: [{ at: 0.35, name: 'pop', gain: 0.45 }, { at: 'w:stars', name: 'shimmer', gain: 0.4 }, { at: 'w:talk', name: 'ding', gain: 0.35 }],
    act(s, c) {
      const stick = smooth(seg(c.t, 0.05, 0.35)), turn = smooth(seg(c.t, 0.5, 0.9));
      s.chart.position.z = -1.372 + 0.1 * (1 - stick);
      momAt(s, MFR, lerp(FCH, faceTo(MFR, DFR), turn)).pose({ armL: [-8, 30, 0], armR: [lerp(90, -8, turn), lerp(0, 30, turn), 0], head: [-8, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const gasp = c.t > c.w('20');
      s.dottie.at(DFR[0], DFR[1], faceTo(DFR, MFR)).pose({ armL: gasp ? [120, 20, 0] : [-8, 30, 0], armR: gasp ? [120, 20, 0] : [-8, 30, 0], head: [-4, 0, 0] }).expr(gasp ? { eyes: 'wide', brows: 'raised', mouth: 'o', blush: 0.5 } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
      hoodPup(s, c, 0);
      s.bean.group.visible = false;
    } },
  // 28 ─ "20 stars? EASY!"  thumbs up -> behind her shoulder Waffles pops up, tongue out
  { id: 'easy', line: 'L24', pad: [0.05, 0.3], cutAt: ['w:easy-0.1'],
    shots: [{ ...frontCam(DFR, faceTo(DFR, MFR), 1.0, 0.98, 0.86, -45, 42), focus: 'dottie' }, { ...frontCam(DFR, faceTo(DFR, MFR), 1.0, 1.0, 0.8, 180, 46), focus: [DFR[0], 0.85, DFR[1]] }],
    sfx: [{ at: 'w:easy', name: 'boing', gain: 0.45 }, { at: 'w:easy+0.3', name: 'file', file: 'audio/sfx/bark1.mp3', gain: 0.35 }],
    act(s, c) {
      const e = c.w('easy'), pt = backOut(seg(c.t, e - 0.15, e + 0.05));
      s.dottie.at(DFR[0], DFR[1], faceTo(DFR, MFR)).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 120, pt), 10, 0], head: [6, 0, 8] }).expr(c.t > e ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'half', brows: 'raised', mouth: 'smirk' });
      const peek = backOut(seg(c.t, e + 0.05, e + 0.35));
      hoodPup(s, c, peek, { yaw: -150, pitch: 10, tongue: 1, ears: 0.8, bark: pulse(c.t, e + 0.3, 0.3) });
      momAt(s, MFR, FCH).pose({ armL: [-8, 30, 0], armR: [80, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      s.bean.group.visible = false;
    } },
  // 29 ─ push in on Duchess, tail flicking: "But the cat... saw EVERYTHING."
  { id: 'saw', line: 'L25', pad: [0.05, 0.4], cuts: 1,
    shots: [{ pos: [0.38, 0.32, 1.85], look: [0.3, 0.28, 1.05], fov: 42, dolly: [-0.03, 0.0, -0.25], focus: [0.3, 0.3, 1.05] }],
    sfx: [{ at: 'w:everything', name: 'sting', gain: 0.45 }],
    act(s, c) {
      catPose(s, c, { at: [0.3, 0, 1.05], f: -10, k: 1.0, glare: c.t > c.w('saw'), pitch: -8, look: c.t > c.w('saw') ? 0 : -50, tailWag: 1.6 });
      s.dottie.at(DFR[0], DFR[1], faceTo(DFR, MFR)).pose(HIPS);
      hoodPup(s, c, 0);
      momAt(s, MFR, FCH).pose(HIPS);
      s.bean.group.visible = false;
    } },
  // 30 ─ Bean peeks back in through the kitchen door: "Follow for more!"
  { id: 'follow', line: 'L26', pad: [0.05, 0.9], cuts: 1,
    shots: [{ ...frontCam(BDOOR_K, 90, 1.25, 0.88, 0.76, -10, 42), focus: 'bean' }],
    sfx: [{ at: 'w:more+0.2', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const lean = smooth(seg(c.t, 0, 0.3));
      beanAt(s, [BDOOR_K[0] - 0.15 * (1 - lean), BDOOR_K[1]], 90).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 70, lean), 20, 0], head: [6, 0, -14 * lean], torso: [0, 0, -10 * lean] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      s.dottie.group.visible = false; s.mom.group.visible = false; s.fridgeLight.intensity = 0.9; s.fridgeLight.position.set(-1.55, 1.1, 0.8);
    } },
];
for (const b of beats) b.loc ??= LOC(b.id);
