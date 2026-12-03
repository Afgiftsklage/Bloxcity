// dec07 — "When your sister starts a ROAST battle"  (genre test: comeback battle with an EXTERNAL narrator; kitchen set from the Blender library)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Narrator: "Dottie and Bean had ONE rule. The LOSER of the roast battle does the DISHES." Roasts fly, each with a picture gag
// (runaway socks, the goldfish playing dead, a staring potato, paw prints out the door). Bean runs dry ("your FACE is... a FACE!"),
// Dottie gloats "Last word WINS! And I ALWAYS get the last word!" Then Mom walks in: "I changed BOTH your DIAPERS." (baby photo).
// Nobody has a comeback, so Mom got the last word and BOTH do the dishes. Dottie: "Okay. NEW rule!" -> loops into "Dottie and Bean had ONE rule."
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const set = { model: 'lib/set_kitchen.glb', noCast: /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain)/, bounds: { x: [-2.3, 2.3], y: [0.05, 2.65], z: [-2.2, 2.2] } };
export const props = [{ file: 'lib/prop_roast_pack.glb' }];
export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks. The table is pushed 0.8 m back (toward the counter) so the kids can square off in front of it.
const DZ = -0.8, TY = 0.62, TC = [-0.55, 0.45 + DZ];
const DL = [-0.91, 0.35], BR = [-0.19, 0.35];               // Dottie left, Bean right, nose to nose
const M1 = [-1.9, 0.78], MM = [-1.58, 0.52];                // Mom in the doorway (left wall), Mom next to the kids
const TOWER = [-0.55, -0.32], TOWER2 = [-0.22, -0.55], BOWL = [-1.0, -0.3], SPUD = [-0.1, -0.3], TUB = [-0.58, -0.14];
const PHOTO = [-0.14, 1.52, -2.172];
const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 58, FB = -58;                                    // squared off, cheated a little toward the camera
const FM1 = 78, FM = faceTo(MM, [-0.55, 0.45]);
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const qf = x => Math.round(x * 30) / 30;
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- cameras
const twoCam = { pos: [-0.55, 0.98, 2.12], look: [-0.55, 0.76, 0.35], fov: 62, focus: 'dottie' };
const twoLow = { pos: [-0.55, 0.62, 1.75], look: [-0.55, 0.8, 0.35], fov: 60, focus: 'dottie' };
const dotCam = { on: 'dottie', dist: 0.84, yaw: -22, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.84, yaw: 22, pitch: 0, fov: 44 };
const dotCU = { ...dotCam, dist: 0.64, yaw: -16, pitch: 2 };
const beanCU = { ...beanCam, dist: 0.64, yaw: 16, pitch: 2 };
const towerCam = { pos: [-0.55, 0.78, 0.72], look: [-0.55, 0.96, -0.32], fov: 52, focus: [-0.55, 0.9, -0.32], dolly: [0, 0.05, -0.05] };
const sockCam = { pos: [-0.75, 0.2, 2.0], look: [-1.45, 0.13, 1.25], fov: 50, focus: [-1.3, 0.1, 1.35], dolly: [-0.06, 0, -0.04] };
const fishCam = { pos: [-0.9, 0.79, 0.34], look: [-1.0, 0.725, -0.3], fov: 40, focus: [-1.0, 0.72, -0.3], dolly: [0, 0, -0.04] };
const spudCam = { pos: [0.19, 0.84, 0.9], look: [0.19, 0.8, -0.3], fov: 44, focus: [0.2, 0.76, -0.3], dolly: [0, 0, -0.04] };
const pawCam = { pos: [-1.0, 0.42, 2.02], look: [-1.75, 0.06, 1.25], fov: 50, focus: [-1.6, 0.05, 1.4], dolly: [-0.04, 0, -0.03] };
const doorCam = { pos: [-0.62, 0.8, 1.72], look: [-1.88, 1.2, 0.78], fov: 48, focus: 'mom', dolly: [-0.05, 0, -0.04] };
const momCam = { pos: [-0.62, 1.05, 1.62], look: [-1.56, 1.19, 0.52], fov: 44, focus: 'mom' };
const momLow = { pos: [-0.75, 0.7, 1.5], look: [-1.56, 1.2, 0.52], fov: 46, focus: 'mom' };
const photoCam = { pos: [PHOTO[0], PHOTO[1], -1.0], look: PHOTO, fov: 44, focus: PHOTO, dolly: [0, 0, -0.1] };
const threeCam = { pos: [0.95, 1.25, 2.15], look: [-0.86, 0.82, 0.4], fov: 62, focus: 'dottie' };

// ---- the baby photo (canvas): two bawling babies in diapers
function drawBabies(c, cv) {
  const W = cv.width, H = cv.height;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#bfe3ff'); g.addColorStop(1, '#ffe9c7'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#f7b6c8'; c.fillRect(0, H * 0.8, W, H * 0.2);
  const baby = (x, skin, hair, bow, name) => {
    const y = H * 0.5, r = H * 0.2;
    c.fillStyle = skin; c.beginPath(); c.ellipse(x, y + r * 1.45, r * 0.85, r * 0.8, 0, 0, PI * 2); c.fill();                       // tummy
    for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(x + sx * r * 1.0, y + r * 1.15, r * 0.3, r * 0.2, sx * 0.5, 0, PI * 2); c.fill();   // arms
      c.beginPath(); c.ellipse(x + sx * r * 0.6, y + r * 2.25, r * 0.3, r * 0.22, 0, 0, PI * 2); c.fill(); }                        // feet
    c.fillStyle = '#ffffff'; c.strokeStyle = '#9fb7c9'; c.lineWidth = 6;                                                                // the diaper
    c.beginPath(); c.moveTo(x - r * 0.95, y + r * 1.5); c.lineTo(x + r * 0.95, y + r * 1.5); c.lineTo(x + r * 0.55, y + r * 2.25); c.lineTo(x - r * 0.55, y + r * 2.25); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y + r * 1.62, r * 0.09, 0, PI * 2); c.fill();                                   // safety pin
    c.fillStyle = skin; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();                                                        // head
    c.fillStyle = hair; c.beginPath(); c.arc(x, y - r * 0.55, r * 0.62, PI, 0); c.fill(); c.beginPath(); c.arc(x + r * 0.1, y - r * 1.02, r * 0.2, 0, PI * 2); c.fill();
    if (bow) { c.fillStyle = '#ff5fa2'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(x, y - r * 1.02); c.lineTo(x + sx * r * 0.45, y - r * 1.32); c.lineTo(x + sx * r * 0.45, y - r * 0.72); c.closePath(); c.fill(); } }
    c.strokeStyle = '#2a1d1a'; c.lineWidth = 9; c.lineCap = 'round';                                                                   // squeezed-shut crying eyes
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(x + sx * r * 0.2, y - r * 0.12); c.lineTo(x + sx * r * 0.55, y - r * 0.25); c.stroke(); }
    c.fillStyle = '#7a1f2b'; c.beginPath(); c.ellipse(x, y + r * 0.38, r * 0.34, r * 0.3, 0, 0, PI * 2); c.fill();                    // bawling mouth
    c.fillStyle = '#ff8fa3'; c.beginPath(); c.ellipse(x, y + r * 0.5, r * 0.2, r * 0.12, 0, 0, PI * 2); c.fill();
    c.fillStyle = '#5cc8ff'; for (const sx of [-1, 1]) for (const k of [0, 1]) { c.beginPath(); c.ellipse(x + sx * r * (0.75 + k * 0.3), y + r * (0.05 + k * 0.45), r * 0.09, r * 0.15, 0, 0, PI * 2); c.fill(); }
    c.fillStyle = '#2a1d1a'; c.font = `bold ${Math.round(H * 0.1)}px "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, H * 0.9);
  };
  baby(W * 0.28, '#F2B890', '#7a4a2a', true, 'DOTTIE'); baby(W * 0.72, '#F7C59A', '#c9843a', false, 'BEAN');
}

const transp = (m, op) => { m.material.transparent = true; m.material.opacity = op; m.material.depthWrite = false; return m; };
export function setup(s) {
  const L = s.lib;
  // goldfish bowl glass: see-through, drawn after the fish
  for (const n of ['FishBowlGlass', 'FishBowlWater', 'FishBowlRim', 'WashTubWater']) { const o = L[n]; if (o) { o.material.transparent = true; o.material.depthWrite = false; o.renderOrder = 3; o.castShadow = false; } }
  s.label(L.BabyPhotoFace, [], { w: 0.38, h: 0.30, bg: '#fff', px: 1024, draw: drawBabies, emissive: 0.05 });
  s.label(L.DogBowlLabel, ['REX'], { w: 0.13, h: 0.05, bg: '#ffffff', px: 512, color: '#c1121f', font: 'bold 150px "DejaVu Sans", sans-serif' });
  // second plate + sponge so both kids can scrub
  s.plateD = L.CleanPlate; s.spongeD = L.Sponge;
  s.plateB = L.CleanPlate.clone(true); s.spongeB = L.Sponge.clone(true); s.scene.add(s.plateB, s.spongeB);
  // warm pendant over the (moved) table, a soft fill on the kids, and a picture light for the baby photo
  s.pend = s.addLight('point', { color: '#ffd9a0', distance: 4.5, pos: [TC[0], 1.7, TC[1]] });
  s.fill = s.addLight('point', { color: '#ffe6c4', distance: 4.0, pos: [-0.55, 1.35, 1.7] });
  s.pic = s.addLight('point', { color: '#fff1d6', distance: 2.0, pos: [PHOTO[0], PHOTO[1] + 0.1, PHOTO[2] + 0.6] });
  // stink puffs (green), soap bubbles, paw prints
  s.stink = []; for (let i = 0; i < 9; i++) s.stink.push(transp(s.prim('sphere', [0.035], { color: '#9bd64a', rough: 1, cast: false }), 0.5));
  s.bub = []; for (let i = 0; i < 14; i++) s.bub.push(transp(s.prim('sphere', [0.022], { color: '#dff6ff', emissive: '#bfeaff', ei: 0.25, rough: 0.1, cast: false }), 0.55));
  s.paws = [];
  for (let i = 0; i < 6; i++) {
    const g = s.prim('group', []); const col = '#6b4a2f';
    const pad = s.prim('sphere', [0.028], { color: col, rough: 0.9, parent: g, cast: false }); pad.scale.set(1.2, 0.08, 1);
    for (const k of [-1, 0, 1]) { const t = s.prim('sphere', [0.012], { color: col, rough: 0.9, parent: g, pos: [k * 0.024, 0, -0.034 + abs(k) * 0.008], cast: false }); t.scale.set(1, 0.1, 1.2); }
    s.paws.push(g);
  }
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['rule', 'socks', 'fish', 'cried', 'stare', 'dog', 'nodog', 'anymore', 'nothing', 'face', 'last', 'mom', 'diapers', 'burn', 'both', 'newrule'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const L = s.lib, i = I[c.id];
  // set dressing: push the table back, clear the fruit, the front chairs and the mug shelf
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Chair0', 'Chair1', 'PendantCord', 'PendantShade', 'PendantLamp']) { const o = s.obj(n); if (o) o.position.z += DZ; }
  for (const n of ['FruitBowl', 'Fruit0', 'Fruit1', 'Fruit2', 'Fruit3', 'Banana', 'Chair2', 'Chair3', 'Shelf', 'ShelfMug0', 'ShelfMug1', 'ShelfMug2', 'SinkMat']) { const o = s.obj(n); if (o) o.visible = false; }
  // kitchen evening light (stage.reset() puts the room rig back every frame)
  s.key.intensity = 15; s.practical.intensity = 0; s.pend.intensity = 3.4; s.fill.intensity = 1.5; s.pic.intensity = 0;
  s.doorOpen = 0;
  // props at home
  const dishes = i >= I.both;
  placeTower(s, c, dishes ? TOWER2 : TOWER, 0.25, dishes ? 9 : 99);
  L.FishBowl.position.set(BOWL[0], TY, BOWL[1]); swim(s, c);
  L.Potato.position.set(SPUD[0], TY, SPUD[1]); L.Potato.rotation.y = 0.25;
  L.BabyPhoto.position.set(...PHOTO);
  L.WashTub.visible = dishes; L.WashTub.position.set(TUB[0], TY, TUB[1]);
  for (const o of [L.SockA, L.SockB, L.DogBowl, s.plateD, s.plateB, s.spongeD, s.spongeB, ...s.stink, ...s.bub, ...s.paws]) o.visible = false;
  s.mom.group.visible = false;
}
function door(s, open) { const d = s.obj('KitchenDoor_Pivot'); if (d) d.rotation.y = -rad(105) * open; s.doorSpill.intensity = 5 * open; }
// the dish tower: every piece leans a little more than the one below (sway in degrees at the top)
function placeTower(s, c, P, sway = 0.25, keep = 99) {
  const L = s.lib; L.DishTower.position.set(P[0], TY, P[1]);
  for (let k = 0; k < 17; k++) { const d = L['Dish' + k]; if (!d) continue; d.visible = k < keep || k === 16 && keep > 16;
    d.rotation.z = rad(sway) * (k / 16) * sin(c.T * 2.1 + k * 0.35) * 2; d.position.x += sin(c.T * 2.1) * rad(sway) * 0.02 * k; }
}
// the goldfish: swims, or plays dead (p 0..1: rolls belly-up and bobs to the top)
function swim(s, c, p = 0) {
  const F = s.lib.Fish, T = s.lib.FishTail;
  F.position.x += 0.022 * sin(c.T * 1.7) * (1 - p); F.position.y += 0.006 * sin(c.T * 2.9) * (1 - p) + 0.062 * p + 0.004 * sin(c.T * 3) * p;
  F.rotation.y = cos(c.T * 1.7) < 0 && p < 0.01 ? PI : 0; F.rotation.x = PI * p;
  T.rotation.y = 0.5 * sin(c.T * 10) * (1 - p);
}
const hideKids = s => { s.dottie.group.visible = false; s.bean.group.visible = false; };
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
// default listening poses (the one who is not talking)
function dotIdle(s, c, e = {}, p = {}) { return s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [4, 0, 0], ...p }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.6, 0], ...e }); }
function beanIdle(s, c, e = {}, p = {}) { return s.bean.at(BR[0], BR[1], FB).pose({ ...HIPS, head: [6, 0, 0], ...p }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [-0.6, 0.1], ...e }); }
// a point in front of a character's mouth
function mouthPt(ch, fwd = 0.16, up = -0.05) { const h = ch.headPos(), f = ch.facing(); return [h.x + sin(f) * fwd, h.y + up, h.z + cos(f) * fwd]; }
function puffs(s, A, dir, tau, n = 9, spread = 0.3) {
  if (tau < 0) return;
  for (let k = 0; k < n; k++) { const p = s.stink[k], u = (tau * 0.8 + k / n) % 1; p.visible = true; const a = k * 2.4, r = 0.02 + 0.07 * u;
    p.position.set(A[0] + dir[0] * spread * u + sin(a) * r, A[1] + 0.1 * u + cos(a) * r * 0.6, A[2] + dir[1] * spread * u + cos(a * 1.3) * r);
    p.scale.setScalar(0.4 + 1.1 * u); p.material.opacity = 0.5 * (1 - u); }
}
// scrubbing: plate in the far hand, sponge in the near hand going round
function scrub(s, ch, who, c, k = 1) {
  const near = who === 'dottie' ? 'R' : 'L', far = who === 'dottie' ? 'L' : 'R', pl = who === 'dottie' ? s.plateD : s.plateB, sp = who === 'dottie' ? s.spongeD : s.spongeB;
  const a = c.T * 13, sc = 1 / ch.scale;
  ch.hold('plate', pl, true, far); pl.position.set(0, -0.31, 0.05); pl.rotation.set(PI / 2 - 0.3, 0, 0); pl.scale.setScalar(sc);
  ch.hold('sponge', sp, true, near); sp.position.set(0, -0.3, 0.03); sp.rotation.set(PI / 2, 0, 0); sp.scale.setScalar(sc);
  const arms = { ['arm' + far]: [62, -14, 0], ['arm' + near]: [58 + 9 * sin(a) * k, -10 + 8 * cos(a) * k, 0] };
  return ch.pose(arms);
}
function bubbles(s, c, n = 14) {
  for (let k = 0; k < n; k++) { const b = s.bub[k], u = (c.T * 0.35 + rnd(k)) % 1; b.visible = true;
    b.position.set(TUB[0] + (rnd(k + 20) - 0.5) * 0.9 + 0.05 * sin(c.T * 2 + k), TY + 0.16 + 0.75 * u, TUB[1] + 0.25 + (rnd(k + 40) - 0.5) * 0.5);
    b.scale.setScalar(0.6 + 1.4 * rnd(k + 60)); b.material.opacity = 0.55 * (1 - u * u); }
}

export const beats = [
  // 1 ─ HOOK (narrator): "Dottie and Bean had ONE rule. The LOSER of the roast battle does the DISHES."
  //     nose to nose in front of a wobbling tower of dirty dishes -> both point: YOU -> the tower leans
  { id: 'rule', line: 'L01', music: 'battle', pad: [0.07, 0.25], cutAt: ['w:the', 'w:does-0.05'], focus: 'dottie',
    shots: [twoCam, twoLow, towerCam],
    sfx: [{ at: 0.02, name: 'sting', gain: 0.3 }, { at: 'w:loser', name: 'whoosh', gain: 0.45 }, { at: 'w:does', name: 'rattle', gain: 0.5 }, { at: 'w:dishes', name: 'clink', gain: 0.6 }, { at: 'w:dishes+0.25', name: 'clink', gain: 0.45 }],
    act(s, c) {
      const lean = smooth(seg(c.t, 0.0, 0.5)), pt = backOut(seg(c.t, c.w('loser') - 0.1, c.w('loser') + 0.15));
      const bump = sin(c.T * 9) * 0.008;
      s.dottie.at(DL[0] + 0.05 * lean + bump, DL[1], FD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 84, pt), lerp(30, -4, pt), 0], head: [2, 0, 0], torso: [10 * lean, 0, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: pt > 0.5 ? 'grin' : 'smirk', look: [0.7, 0] });
      s.bean.at(BR[0] - 0.05 * lean - bump, BR[1], FB).pose({ armR: [-8, 30, 0], armL: [lerp(-8, 84, pt), lerp(30, -4, pt), 0], head: [6, 0, 0], torso: [10 * lean, 0, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: pt > 0.5 ? 'teeth' : 'frown', look: [-0.7, 0.1] });
      const ins = c.t >= qf(c.w('does') - 0.05);
      placeTower(s, c, TOWER, ins ? 2.4 : 0.5);
      if (ins) hideKids(s);
    } },
  // 2 ─ Dottie: "Your feet STINK so bad, your SOCKS ran away!"  -> two socks on tiny legs leg it across the floor
  { id: 'socks', line: 'L02', pad: [0.05, 0.4], cutAt: ['w:your+2.0'],
    shots: [dotCam, sockCam],
    sfx: [{ at: 'w:stink', name: 'squish', gain: 0.4 }, { at: 'w:socks', name: 'boing', gain: 0.4 }, { at: 'w:socks+0.2', name: 'squeak', gain: 0.35 }, { at: 'w:socks+0.45', name: 'squeak', gain: 0.35 }, { at: 'w:socks+0.7', name: 'squeak', gain: 0.35 }, { at: 'w:socks+0.95', name: 'squeak', gain: 0.35 }, { at: 'w:socks+1.2', name: 'squeak', gain: 0.3 }],
    act(s, c) {
      const pinch = backOut(seg(c.t, c.w('stink') - 0.15, c.w('stink') + 0.1)), fan = sin(c.T * 18) * 16;
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [lerp(-8, 128, pinch), 34, 0], armR: [lerp(-8, 70, pinch), fan * pinch, 0], head: [-4, 0, 6], torso: [-8 * pinch, 0, 0] })
        .expr({ eyes: pinch > 0.5 ? 'squint' : 'half', brows: 'raised', mouth: 'grin', look: [0.6, -0.2] });
      beanIdle(s, c, { eyes: 'wide', brows: 'angry', mouth: 'o' });
      const cut = qf(c.w('your') + 2.0);
      if (c.t >= cut) {
        hideKids(s); const L = s.lib, tau = c.t - cut;
        [[L.SockA, 0], [L.SockB, 0.18]].forEach(([so, lag], k) => {
          const u = sat((tau - lag) / 1.5), x = lerp(-0.85, -1.95, u), z = 1.45 - k * 0.22 - 0.25 * u, hop = abs(sin((tau - lag) * 13));
          so.visible = true; so.position.set(x, 0.085 * hop, z); so.rotation.set(0, PI + 0.3, 0.22 * sin((tau - lag) * 13));
          for (const sz of [-1, 1]) { const st = L[(k ? 'SockB' : 'SockA') + 'Step' + sz]; if (st) st.rotation.z = sz * 0.9 * sin((tau - lag) * 26); }
        });
        const A = [L.SockB.position.x + 0.2, 0.2, L.SockB.position.z]; puffs(s, A, [0.6, 0.2], tau + 0.3, 6, 0.25);
      }
    } },
  // 3 ─ Bean: "You SING so bad, the goldfish plays DEAD!"  -> the goldfish rolls belly-up
  { id: 'fish', line: 'L03', pad: [0.05, 0.45], cutAt: ['w:the-0.02'],
    shots: [beanCam, fishCam],
    sfx: [{ at: 'w:sing', name: 'wah', gain: 0.35 }, { at: 'w:dead', name: 'slide', gain: 0.5 }, { at: 'w:dead+0.42', name: 'pop', gain: 0.55 }, { at: 'w:dead+0.5', name: 'gurgle', gain: 0.35 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('sing') - 0.1, c.w('sing') + 0.15));
      s.bean.at(BR[0], BR[1], FB + 6).pose({ armR: [-8, 30, 0], armL: [lerp(-8, 90, pt), lerp(30, 0, pt), 0], head: [4, 0, -6], torso: [6 * pt, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', look: [-0.6, 0] });
      dotIdle(s, c, { eyes: 'wide', brows: 'angry', mouth: 'o' });
      if (c.t >= qf(c.w('the') - 0.02)) { hideKids(s); swim(s, c, easeInOut(seg(c.t, c.w('dead') - 0.05, c.w('dead') + 0.45))); }
    } },
  // 4 ─ Dottie: "You CRIED at a cartoon about a POTATO!"  -> Bean goes red
  { id: 'cried', line: 'L04', pad: [0.05, 0.2], cutAt: ['w:about-0.05'],
    shots: [dotCU, { ...beanCU, dist: 0.6 }],
    sfx: [{ at: 'w:cried', name: 'wah', gain: 0.4 }, { at: 'w:potato', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const rub = sin(c.T * 12) * 10;
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [118 + rub, 30, 0], armR: [118 - rub, 30, 0], head: [6, 0, 8 * sin(c.T * 5)] }).expr({ eyes: 'happy', brows: 'sad', mouth: 'grin', look: [0.6, 0] });
      const hit = smooth(seg(c.t, c.w('about'), c.w('potato') + 0.1));
      beanIdle(s, c, { eyes: 'shock', brows: 'worried', mouth: 'teeth', blush: 0.75 * hit, sweat: hit > 0.5, look: [-0.5, 0] }, { armL: [-8, 12, 0], armR: [-8, 12, 0], head: [8, 0, 0], squash: 1 - 0.04 * hit });
    } },
  // 5 ─ Bean: "You LOST a staring contest TO a potato!"  -> Dottie eye to eye with the potato... and she blinks
  { id: 'stare', line: 'L05', pad: [0.05, 0.55], cutAt: ['w:to-0.05'],
    shots: [beanCam, spudCam],
    sfx: [{ at: 'w:lost', name: 'pop', gain: 0.5 }, { at: 'w:potato+0.5', name: 'tick', gain: 0.6 }, { at: 'w:potato+0.62', name: 'wah', gain: 0.45 }],
    act(s, c) {
      const cut = qf(c.w('to') - 0.05);
      if (c.t < cut) {
        const pt = backOut(seg(c.t, c.w('lost') - 0.1, c.w('lost') + 0.15));
        s.bean.at(BR[0], BR[1], FB + 6).pose({ armR: [-8, 30, 0], armL: [lerp(-8, 92, pt), 0, 0], head: [2, 0, 0], torso: [8 * pt, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'scream', look: [-0.6, 0] });
        dotIdle(s, c, { eyes: 'wide', brows: 'worried', mouth: 'o' });
      } else {                                  // the flashback: Dottie bent over the table end, nose to nose with the potato
        s.bean.group.visible = false;
        const blink = c.t > c.w('potato') + 0.5;
        s.lib.Potato.position.set(-0.02, TY, -0.3); s.lib.Potato.rotation.y = rad(48);
        s.dottie.at(0.42, -0.34, -52).pose({ armL: [-8, 14, 0], armR: [-8, 14, 0], torso: [6, 0, 0], head: [6, 0, 0], auto: { blink: false, idle: 0.3 } })
          .expr(blink ? { eyes: 'closed', brows: 'worried', mouth: 'wobble', sweat: true } : { eyes: 'wide', brows: 'angry', mouth: 'flat', look: [0, 0], sweat: c.t > c.w('potato') + 0.2 });
      }
    } },
  // 6 ─ Dottie: "Your BREATH made the dog run AWAY!"  -> a green cloud rolls out of Bean
  { id: 'dog', line: 'L06', pad: [0.05, 0.2], cutAt: ['w:the-0.03'],
    shots: [dotCam, { ...beanCU, dist: 0.7, yaw: 8 }],
    sfx: [{ at: 'w:breath', name: 'whoosh', gain: 0.5 }, { at: 'w:the', name: 'squish', gain: 0.35 }],
    act(s, c) {
      const fan = sin(c.T * 20) * 18, on = backOut(seg(c.t, c.w('breath') - 0.1, c.w('breath') + 0.1));
      s.dottie.at(DL[0] - 0.04 * on, DL[1], FD - 6).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 82, on), fan * on, 0], head: [-6, 0, 0], torso: [-10 * on, 0, 0] }).expr({ eyes: 'squint', brows: 'angry', mouth: 'grin', look: [0.6, 0] });
      const b = beanIdle(s, c, { eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.5, 0] }, { armL: [-8, 14, 0], armR: [-8, 14, 0] });
      puffs(s, mouthPt(b, 0.2, -0.17), [-0.95, 0.1], c.t - c.w('breath'), 7, 0.4);
    } },
  // 7 ─ Bean: "We don't HAVE a dog!"
  { id: 'nodog', line: 'L07', pad: [0.05, 0.12],
    shots: [{ ...beanCam, dist: 0.78, yaw: 26 }],
    sfx: [{ at: 'w:have', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const up = backOut(seg(c.t, 0.05, 0.25));
      s.bean.at(BR[0], BR[1], FB + 4).pose({ armL: [lerp(-8, 60, up), 60 * up, 0], armR: [lerp(-8, 60, up), 60 * up, 0], head: [-2, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'scream', look: [-0.6, 0] });
      dotIdle(s, c);
    } },
  // 8 ─ Dottie, very slowly: "Not ANYMORE."  -> an empty bowl marked REX, paw prints out the door
  { id: 'anymore', line: 'L08', music: 'stop', pad: [0.1, 1.05], cutAt: [1.8],
    shots: [{ ...dotCU, dist: 0.58, yaw: -10, pitch: 3 }, pawCam],
    sfx: [{ at: 'w:anymore', name: 'sting', gain: 0.4 }, { at: 1.82, name: 'rattle', gain: 0.4 }, { at: 2.2, name: 'cricket', gain: 0.45 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ ...HIPS, head: [4, 0, 8], torso: [6, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.5, 0] });
      beanIdle(s, c, { eyes: 'shock', brows: 'worried', mouth: 'o' });
      if (c.t >= 1.8) {
        hideKids(s); const L = s.lib, tau = c.t - 1.8, w = Math.exp(-tau * 3.2);
        L.DogBowl.visible = true; L.DogBowl.position.set(-1.42, 0.012 * w, 1.42); L.DogBowl.rotation.set(0.22 * w * sin(tau * 30), 0.35, 0.22 * w * cos(tau * 30));
        s.paws.forEach((p, k) => { p.visible = true; const u = k / 5; p.position.set(lerp(-1.6, -2.08, u) + (k % 2 ? 0.05 : -0.05) * 0.5, 0.004, lerp(1.3, 0.92, u) + (k % 2 ? 0.05 : -0.05)); p.rotation.y = rad(55); p.scale.setScalar(1.25); });
      }
    } },
  // 9 ─ narrator: "Bean had NOTHING left."   crickets
  { id: 'nothing', line: 'L09', pad: [0.08, 0.3], focus: 'bean',
    shots: [{ ...beanCU, dist: 0.6, yaw: 12, pitch: 2 }],
    sfx: [{ at: 0.0, name: 'cricket', gain: 0.4 }, { at: 'w:nothing', name: 'tick', gain: 0.4 }],
    act(s, c) {
      const dart = sin(c.T * 7) > 0 ? 0.6 : -0.6;
      s.bean.at(BR[0], BR[1], FB + 4).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [6, 0, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'worried', mouth: 'wobble', sweat: true, look: [dart, 0.1] });
      dotIdle(s, c, { eyes: 'happy', mouth: 'grin' });
    } },
  // 10 ─ Bean: "Well... your FACE is... a FACE!"   (Dottie: unimpressed)
  { id: 'face', line: 'L10', music: 'battle', pad: [0.05, 0.3], cutAt: ['w:your-0.1', 'w:a-0.08'],
    shots: [beanCam, { ...beanCU, yaw: 20 }, twoCam],
    sfx: [{ at: 'w:well', name: 'tick', gain: 0.4 }, { at: 'w:is', name: 'tick', gain: 0.4 }, { at: 'w:face', nth: 1, name: 'wah', gain: 0.5 }],
    act(s, c) {
      const think = smooth(seg(c.t, 0.1, 0.6)), ta = backOut(seg(c.t, c.w('a') - 0.05, c.w('a') + 0.25)), done = c.t > c.w('a') + 0.75;
      s.bean.at(BR[0], BR[1], FB + 4).pose({ armR: [-8, 20, 0], armL: [lerp(lerp(-8, 120, think), 96, ta), lerp(20, 0, ta), 0], head: [lerp(-14 * think, 2, ta), 0, 0], torso: [8 * ta, 0, 0] })
        .expr(ta > 0.3 ? { eyes: done ? 'wide' : 'happy', brows: done ? 'worried' : 'raised', mouth: done ? 'teeth' : 'scream', sweat: done, look: [-0.6, 0] } : { eyes: 'squint', brows: 'worried', mouth: 'wobble', sweat: true, look: [0.3, 0.7] });
      dotIdle(s, c, { eyes: 'half', brows: 'skeptic', mouth: 'flat' }, { armL: [48, -34, 0], armR: [48, -34, 0], head: [2, 0, 6] });
    } },
  // 11 ─ Dottie: "HA! Last word WINS! And I ALWAYS get the last word!"   (behind her, the door opens)
  { id: 'last', line: 'L11', pad: [0.05, 0.2], cutAt: ['w:last-0.05', 'w:and-0.05', 'w:get-0.1'],
    shots: [dotCU, twoLow, { on: 'dottie', dist: 0.95, yaw: 4, pitch: -12, fov: 46 }, { pos: [0.5, 0.9, 1.25], look: [-1.3, 0.95, 0.55], fov: 54, focus: 'dottie' }],
    sfx: [{ at: 'w:ha', name: 'pop', gain: 0.55 }, { at: 'w:wins', name: 'ding', gain: 0.5 }, { at: 'w:always', name: 'jingle', gain: 0.35 }, { at: 'w:get+0.25', name: 'creak', gain: 0.6 }],
    act(s, c) {
      const poke = c.t > c.w('last') - 0.05 && c.t < c.w('and') - 0.05, hero = c.t >= c.w('and') - 0.05, jab = abs(sin(c.T * 9)) * 14;
      const jump = hero ? abs(sin((c.t - c.w('and')) * 7)) * 0.04 : 0;
      s.dottie.at(DL[0] + (poke ? 0.06 : 0), DL[1], FD - (hero ? 22 : 0), jump).pose(hero ? { armL: [158, 28, 0], armR: [158, 28, 0], head: [-10, 0, 0], torso: [-8, 0, 0] }
        : poke ? { armL: [-8, 30, 0], armR: [70 + jab, -6, 0], head: [2, 0, 0], torso: [10, 0, 0] } : { ...HIPS, head: [-14, 0, 0], torso: [-10, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'scream', blush: 0.3, look: [0.5, 0] });
      beanIdle(s, c, { eyes: 'sad', brows: 'sad', mouth: 'frown', look: [-0.5, -0.2] }, { armL: [-8, 10, 0], armR: [-8, 10, 0], head: [14, 0, 0], torso: [poke ? -6 : 4, 0, 0] });
      const op = smooth(seg(c.t, c.w('get') + 0.25, c.w('get') + 0.75));
      door(s, op);
      if (op > 0.02) momAt(s, M1, FM1).pose({ ...HIPS, head: [-10, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.3] });
    } },
  // 12 ─ narrator: "Then MOM walked in."   (music stops)
  { id: 'mom', line: 'L12', music: 'stop', pad: [0.1, 0.3], cutAt: ['w:walked'], focus: 'mom',
    shots: [doorCam, { ...twoCam, pos: [-0.3, 0.95, 1.95], look: [-0.62, 0.78, 0.35], fov: 56 }],
    sfx: [{ at: 0.0, name: 'scratch', gain: 0.5 }, { at: 'w:mom', name: 'sting', gain: 0.5 }, { at: 'w:mom', name: 'thud', gain: 0.5 }, { at: 'w:walked', name: 'step', gain: 0.5 }, { at: 'w:walked+0.3', name: 'step', gain: 0.5 }, { at: 'w:walked+0.6', name: 'step', gain: 0.5 }],
    act(s, c) {
      door(s, 1);
      const go = smooth(seg(c.t, c.w('walked'), c.dur)), P = mix2(M1, MM, go);
      momAt(s, P, lerp(FM1, FM, go)).pose({ armL: [48, -34, 0], armR: [48, -34, 0], head: [-10, 0, 0], ...(go > 0 && go < 1 ? walk(c, 0.7, 9) : {}) }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.4, 0.3] });
      const turn = smooth(seg(c.t, 0.15, 0.45));
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [lerp(158, -8, turn), 28, 0], armR: [lerp(158, -8, turn), 28, 0], head: [2, yawTo(DL, FD, M1, 80) * turn, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.7 * turn, 0.2] });
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 12, 0], armR: [-8, 12, 0], head: [2, yawTo(BR, FB, M1, 50) * turn, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.8, 0.2] });
    } },
  // 13 ─ Mom, flat: "I changed BOTH your DIAPERS."  -> the baby photo on the wall
  { id: 'diapers', line: 'L13', pad: [0.25, 0.75], cutAt: ['w:diapers-0.08'],
    shots: [momLow, photoCam],
    sfx: [{ at: 'w:both', name: 'tick', gain: 0.5 }, { at: 'w:diapers', name: 'ding', gain: 0.6 }, { at: 'w:diapers+0.45', name: 'wah', gain: 0.5 }],
    act(s, c) {
      door(s, 1);
      s.fill.intensity = 0.7; s.pend.intensity = 2.2; s.doorSpill.intensity = 1.5;
      const pt = backOut(seg(c.t, c.w('both') - 0.1, c.w('both') + 0.15));
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 74, pt), lerp(30, -30, pt), 0], head: [-8, 0, 0], torso: [4, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.4, 0.3] });
      s.dottie.at(DL[0], DL[1], FD - 40).pose({ armL: [-8, 12, 0], armR: [-8, 12, 0], head: [-4, 30, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', look: [-0.7, 0.3] });
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 12, 0], armR: [-8, 12, 0], head: [-2, 20, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.8, 0.3] });
      if (c.t >= qf(c.w('diapers') - 0.08)) { s.pic.intensity = 0.12; s.key.intensity = 6; s.pend.intensity = 1.2; }
    } },
  // 14 ─ the burn lands: two red faces... and the goldfish plays dead again
  { id: 'burn', dur: 1.7, cutAt: [0.9], focus: 'dottie',
    shots: [{ ...twoCam, pos: [-0.55, 0.94, 2.0] }, fishCam],
    sfx: [{ at: 0.05, name: 'cricket', gain: 0.5 }, { at: 0.95, name: 'slide', gain: 0.45 }, { at: 1.3, name: 'pop', gain: 0.55 }],
    act(s, c) {
      door(s, 1);
      const sh = smooth(seg(c.t, 0, 0.5));
      s.dottie.at(DL[0], DL[1], FD - 50).pose({ armL: [-8, 8, 0], armR: [-8, 8, 0], head: [8, 0, 0], squash: 1 - 0.06 * sh, auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', blush: 0.85 * sh, look: [0, 0.1] });
      s.bean.at(BR[0], BR[1], FB + 50).pose({ armL: [-8, 8, 0], armR: [-8, 8, 0], head: [8, 0, 0], squash: 1 - 0.06 * sh, auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', blush: 0.85 * sh, look: [0, 0.1] });
      if (c.t >= 0.9) { hideKids(s); swim(s, c, easeInOut(seg(c.t, 0.95, 1.35))); }
      else momAt(s, MM, FM).pose({ armL: [48, -34, 0], armR: [48, -34, 0], head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk' });
    } },
  // 15 ─ narrator: "Nobody had a comeback for THAT. Mom got the LAST word. So they BOTH did the dishes."
  { id: 'both', line: 'L14', music: 'dishes', pad: [0.1, 0.3], cutAt: ['w:for-0.2', 'w:mom-0.05', 'w:so-0.05', 'w:did-0.05'], focus: 'dottie',
    shots: [threeCam, { ...beanCU, dist: 0.62, yaw: 24 }, momCam, twoCam, { on: 'dottie', dist: 0.7, yaw: -24, pitch: 2, fov: 44 }],
    sfx: [{ at: 'w:that', name: 'wah', gain: 0.4 }, { at: 'w:last', name: 'ding', gain: 0.5 }, { at: 'w:so', name: 'whoosh', gain: 0.4 }, { at: 'w:so+0.1', name: 'squish', gain: 0.4 }, { at: 'w:both', name: 'squeak', gain: 0.35 }, { at: 'w:did', name: 'squeak', gain: 0.35 }, { at: 'w:dishes', name: 'clink', gain: 0.5 }],
    act(s, c) {
      const dish = c.t >= qf(c.w('so') - 0.05);
      // before the dishes: tower and table still as they were (base() already switched to the washing-up layout for this beat)
      if (!dish) { s.lib.WashTub.visible = false; placeTower(s, c, TOWER, 0.4); door(s, 1); }
      if (!dish) {
        const tr = c.t >= qf(c.w('for') - 0.2) && c.t < qf(c.w('mom') - 0.05), u = seg(c.t, c.w('for') - 0.2, c.w('mom') - 0.05);
        momAt(s, MM, FM).pose(c.t >= c.w('mom') ? { armL: [-8, 30, 0], armR: [150, 20, 0], head: [-8, 0, 0] } : { armL: [48, -34, 0], armR: [48, -34, 0], head: [-8, 0, 0] })
          .expr({ eyes: c.t >= c.w('mom') ? 'happy' : 'half', brows: 'raised', mouth: c.t >= c.w('mom') ? 'grin' : 'smirk', look: [0.4, 0.3] });
        s.dottie.at(DL[0], DL[1], FD - 40).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [-2, 28, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o', blush: 0.6, look: [-0.6, 0.3] });
        // Bean tries: finger up, mouth open... nothing comes, finger down
        const up = tr ? sin(sat(u) * PI) : 0;
        s.bean.at(BR[0], BR[1], FB + (tr ? 8 : 0)).pose({ armR: [-8, 12, 0], armL: [lerp(-8, 128, up), 12, 0], head: [tr ? -4 : -2, tr ? 0 : 20, 0] })
          .expr(tr ? { eyes: 'wide', brows: 'worried', mouth: up > 0.6 ? 'o' : 'wobble', blush: 0.6, sweat: true, look: [-0.5, 0.2] } : { eyes: 'wide', brows: 'worried', mouth: 'o', blush: 0.6, look: [-0.8, 0.3] });
      } else {
        const d = scrub(s, s.dottie.at(DL[0], DL[1], FD), 'dottie', c); d.pose({ head: [14, 0, 0], torso: [8, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.2, -0.5] });
        const b = scrub(s, s.bean.at(BR[0], BR[1], FB), 'bean', c, 0.8); b.pose({ head: [14, 0, 0], torso: [8, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', look: [-0.2, -0.5] });
        bubbles(s, c);
      }
    } },
  // 16 ─ Dottie, scrubbing, then the finger goes up: "Okay. NEW rule!"  -> loops to "Dottie and Bean had ONE rule."
  { id: 'newrule', line: 'L15', pad: [0.05, 0.12], cutAt: ['w:new-0.08'],
    shots: [{ on: 'dottie', dist: 0.72, yaw: -20, pitch: 2, fov: 44 }, twoCam],
    sfx: [{ at: 'w:okay', name: 'squeak', gain: 0.3 }, { at: 'w:new', name: 'pop', gain: 0.55 }, { at: 'w:rule', name: 'ding', gain: 0.5 }],
    act(s, c) {
      const up = backOut(seg(c.t, c.w('new') - 0.1, c.w('new') + 0.15));
      const d = scrub(s, s.dottie.at(DL[0], DL[1], FD), 'dottie', c, 1 - up);
      d.pose({ armR: [lerp(58, 165, up), lerp(-10, 8, up), 0], head: [lerp(12, -6, up), 0, 0], torso: [lerp(8, 0, up), 0, 0] })
        .expr(up > 0.4 ? { eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0.6, 0] } : { eyes: 'half', brows: 'angry', mouth: 'frown', look: [0.2, -0.5] });
      const b = scrub(s, s.bean.at(BR[0], BR[1], FB), 'bean', c, 0.8);
      b.pose({ head: [lerp(14, 2, up), 0, 0], torso: [8, 0, 0] }).expr(up > 0.5 ? { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0.1] } : { eyes: 'sad', brows: 'sad', mouth: 'frown', look: [-0.2, -0.5] });
      bubbles(s, c);
    } },
];
