// EP05 — "In This Town, a Monster Copies Your MOM'S Voice"  (first horror episode: toy characters, the cozy room at night, ~45 s)
// The monster is never shown in full: a voice through the door, light and shadows under it, and two eyes rising behind the foot of the bed.
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
};

// ---- blocking marks: both kids sit up side by side in Bean's bed, legs under the duvet, facing the room (and the door, front-left)
const BP = [-2.0, -1.74], BY = 0.49 - 0.30 + 0.02;           // Bean (wall side)
const DP = [-1.52, -1.74], DY = 0.49 - 0.30 * 1.12 + 0.02;   // Dottie (room side)
const DOOR = [-2.36, 1.0, 1.05];                             // door centre (left wall)
const GAP = [-2.3, 0.004, 1.05];                             // light strip under the door
const FOOT = [-1.78, 0.0, -0.17];                            // behind the foot of the bed: where the thing rises
const sin = Math.sin, PI = Math.PI;
const tremble = (c, amp = 1) => sin(c.T * 41) * 1.8 * amp;

// ---- shared camera setups
const doorWide = { pos: [-0.55, 1.3, -0.95], look: [-2.36, 0.92, 1.05], fov: 46, focus: DOOR };
const doorLow = { pos: [-1.2, 0.3, 0.2], look: [-2.36, 0.25, 1.08], fov: 44, focus: [-2.32, 0.1, 1.05], dolly: [-0.05, 0, 0.02] };
const fromDoor = { pos: [-1.95, 1.3, 0.55], look: [-1.76, 0.86, -1.74], fov: 34 };                // the kids, seen from where the voice is
const twoShot = { pos: [-1.74, 1.05, -0.62], look: [-1.76, 0.88, -1.74], fov: 44 };
const overKids = { pos: [-1.76, 1.32, -2.05], look: [-1.78, 0.5, -0.2], fov: 40, focus: [FOOT[0], 0.6, FOOT[2]] };   // between their heads, toward the bed's foot
const phoneCU = { pos: [-1.68, 0.95, -1.05], look: [-1.74, 0.77, -1.5], fov: 36, focus: [-1.74, 0.77, -1.5] };
const beanCU = (yaw = -10, dist = 0.86, pitch = 2) => ({ on: 'bean', dist, yaw, pitch });
const dotCU = (yaw = 12, dist = 0.92, pitch = 2) => ({ on: 'dottie', dist, yaw, pitch });

// ---- props + lights built in code (setup runs once)
export function setup(s) {
  // flashlight (Bean, left hand) with a real beam
  const fl = s.flashG = s.prim('group', [], { pos: [0, -0.25, 0.03] });
  s.prim('cyl', [0.024, 0.02, 0.13], { color: '#2f5fd0', rough: 0.35, parent: fl });
  s.prim('cyl', [0.03, 0.026, 0.035], { color: '#2b2b33', rough: 0.4, parent: fl, pos: [0, -0.075, 0] });
  s.flashLens = s.prim('cyl', [0.026, 0.026, 0.004], { color: '#fff8d8', emissive: '#fff4c8', ei: 0, parent: fl, pos: [0, -0.094, 0] });
  s.flashBeam = s.addLight('spot', { color: '#fff1cf', angle: 0.34, penumbra: 0.55, distance: 7, parent: fl, pos: [0, -0.1, 0], target: [0, -1.2, 0] });
  s.chin = s.addLight('point', { color: '#fff0d0', distance: 0.9 });                       // "flashlight under the chin" for the hook
  // phone (Dottie, right hand): body + glowing screen + its glow on her face
  const ph = s.phoneG = s.prim('group', [], { pos: [0, -0.27, 0.035] });
  s.prim('box', [0.078, 0.15, 0.014], { color: '#17171d', rough: 0.4, parent: ph });
  s.phoneScreen = s.label(ph, [], { w: 0.068, h: 0.135, bg: '#0b1d3a', px: 512, emissive: 0, draw: (c, cv) => {
    const W = cv.width, H = cv.height; c.fillStyle = '#ffffff'; c.font = 'bold 120px "DejaVu Sans", sans-serif'; c.fillText('Mom', W / 2, H * 0.3);
    c.font = '54px "DejaVu Sans", sans-serif'; c.fillStyle = '#b8c8e8'; c.fillText('calling…', W / 2, H * 0.4);
    c.fillStyle = '#2fd16b'; c.beginPath(); c.arc(W * 0.3, H * 0.8, 62, 0, 7); c.fill(); c.fillStyle = '#e8434a'; c.beginPath(); c.arc(W * 0.7, H * 0.8, 62, 0, 7); c.fill(); } });
  s.phoneScreen.position.z = 0.0075;
  s.phoneGlow = s.addLight('point', { color: '#9cc4ff', distance: 1.1, parent: ph, pos: [0, 0, 0.12] });
  // light leaking under the door + the monster's feet blocking it
  s.gap = s.prim('box', [0.05, 0.003, 0.86], { color: '#000', emissive: '#ffc77a', ei: 0, pos: GAP, cast: false });
  s.gapLight = s.addLight('point', { color: '#ffc77a', distance: 1.1, pos: [-2.18, 0.02, 1.05] });
  s.feet = [0, 1].map(i => s.prim('box', [0.07, 0.006, 0.13], { color: '#040406', rough: 1, pos: [-2.31, 0.005, 0.9 + i * 0.26], cast: false }));
  // the thing behind the foot of the bed: a black head that is almost invisible in the dark, two glowing eyes and a thin grin
  const m = s.monster = s.prim('group', [], { pos: FOOT, rot: [0, PI, 0] });
  s.prim('sphere', [0.2], { color: '#050507', rough: 0.95, parent: m, pos: [0, 0, 0] }).scale.set(1.08, 1.22, 1);
  s.eyes = [-1, 1].map(sx => s.prim('sphere', [0.04], { color: '#000', emissive: '#f2f6ff', ei: 7, parent: m, pos: [sx * 0.08, 0.04, 0.19], cast: false }));
  s.grin = Array.from({ length: 9 }, (_, i) => { const a = (i - 4) / 4; return s.prim('box', [0.026, 0.02 - Math.abs(a) * 0.008, 0.01], { color: '#000', emissive: '#f2f6ff', ei: 4.5, parent: m, pos: [a * 0.11, -0.075 + a * a * 0.04, Math.sqrt(0.04 - (a * 0.11) ** 2 - (0.075 - a * a * 0.04) ** 2) + 0.004], rot: [0, a * 0.5, a * 0.35], cast: false }); });
  s.eyeGlow = s.addLight('point', { color: '#b9d4ff', distance: 1.0, parent: m, pos: [0, 0.04, 0.3] });
}

// ---- story state (pure function of the beat index, so frames can render in any order)
const ORDER = ['hook', 'rule', 'knock', 'mom', 'home', 'night', 'buzz', 'phone', 'turn', 'open', 'scream', 'quiet', 'gone', 'bed', 'notme', 'eyes'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  // horror night: floor lamp and string lights off, cooler moonlight, a touch darker
  s.practical.intensity = 0.25; s.key.intensity = 14; s.key.color.set('#9db2ff'); s.hemi.intensity = 0.55;
  if (s.mats.lampshade) s.mats.lampshade.emissiveIntensity = 0.15;
  for (const k in s.mats) if (k.startsWith('bulb')) s.mats[k].emissiveIntensity = 0.25;
  s.renderer.toneMappingExposure = 1.0;
  s.setCake([]); s.obj('Cake').visible = false; s.obj('BlanketLump').visible = false; s.obj('BlanketPile').visible = true;
  s.setClock('12:00');
  // the hallway light under the door is on from the knock until the thing leaves
  gap(s, i >= I.knock && i < I.quiet ? 1 : 0, false);
  s.monster.visible = false; feet(s, i >= I.knock && i < I.quiet ? 0 : -1);
  flash(s, 0); s.chin.intensity = 0;
}
function gap(s, on, red, level = 0) {
  const col = red ? '#ff2a1a' : '#ffc77a';
  s.gap.material.emissive.set(col); s.gap.material.emissiveIntensity = (red ? 2.2 : 1.1) * on * (1 + 0.6 * level);
  s.gapLight.color.set(col); s.gapLight.intensity = (red ? 0.22 : 0.1) * on * (1 + 0.8 * level);
}
function feet(s, z) { s.feet.forEach((f, i) => { f.visible = z > -0.5; f.position.z = 0.9 + i * 0.26 + z; }); }   // z offset along the gap; -1 = hidden
function flash(s, on, power = 1) { s.flashBeam.intensity = 26 * on * power; s.flashLens.material.emissiveIntensity = 2 * on; }
function phone(s, on, ring = 0) { s.phoneScreen.material.emissiveIntensity = 0.9 * on; s.phoneGlow.intensity = (0.12 + 0.06 * ring) * on; }

// ---- the kids. p: lean (torso fwd), twist, side, head [up, left, tilt], armL/armR, lift
function bean(s, p = {}) {
  return s.bean.at(BP[0], BP[1], p.face ?? 6, BY).sit().pose({ torso: [p.lean ?? 0, p.twist ?? 0, p.side ?? 0], head: p.head ?? [0, 0, 0],
    armL: p.armL ?? [12, 12, 0], armR: p.armR ?? [0, 14, 0], lift: p.lift ?? 0, auto: p.auto ?? {} });
}
function dot(s, p = {}) {
  return s.dottie.at(DP[0], DP[1], p.face ?? -6, DY).sit().pose({ torso: [p.lean ?? 0, p.twist ?? 0, p.side ?? 0], head: p.head ?? [0, 0, 0],
    armL: p.armL ?? [0, 14, 0], armR: p.armR ?? [10, 12, 0], lift: p.lift ?? 0, auto: p.auto ?? {} });
}
// Bean points the flashlight at the door (left arm forward, across toward the front-left)
const aimDoor = { armL: [84, -8, 0] };
// scared huddle: they lean together, Dottie's right arm around Bean
function huddle(s, c, k = 1, look = [-4, -16, 0]) {
  const b = bean(s, { side: -5 * k + tremble(c, 0.5 * k), twist: 8 * k, head: [look[0], look[1] + 6, look[2]], ...aimDoor, armR: [lerp(0, 30, k), lerp(14, 4, k), 0], auto: { blink: false } })
    .hold('flash', s.flashG, true, 'L').expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.3, 0], sweat: true });
  const d = dot(s, { side: 6 * k + tremble(c, 0.5 * k), twist: -10 * k, head: look, armR: [lerp(10, 72, k), lerp(12, 62, k), 0], armL: [lerp(0, 50, k), lerp(14, -20, k), 0], auto: { blink: false } })
    .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.3, 0], sweat: true });
  flash(s, 1); return [b, d];
}

export const beats = [
  // 1 ─ HOOK: "In this town… there's a monster that copies your MOM'S voice."  Flashlight under the chin.
  { id: 'hook', line: 'L01', music: 'lullaby',
    shots: [beanCU(-4, 0.8, 0), beanCU(34, 0.95, 6), beanCU(8, 0.66, -3)],
    sfx: [{ at: 0.02, name: 'click', gain: 0.8 }, { at: 'w:monster', name: 'rumble', gain: 0.5 }, { at: 'w:moms', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const b = bean(s, { lean: 4, armL: [34, -26, 0], head: [6, 0, 0] }).hold('flash', s.flashG, true, 'L');
      s.flashG.rotation.set(PI * 0.82, 0, 0);                          // flashlight turned up toward his face
      const h = s.bean.headPos(); s.chin.position.set(h.x + 0.01, h.y - 0.13, h.z + 0.24); s.chin.intensity = 0.13 + 0.01 * sin(c.T * 13);
      s.flashLens.material.emissiveIntensity = 1.2;
      const m = c.w('moms'), k = seg(c.t, m - 0.1, m + 0.15);
      b.expr({ eyes: k > 0.5 ? 'wide' : 'half', brows: k > 0.5 ? 'raised' : 'angry', mouth: 'whisper', look: [0, 0] });
      dot(s, { head: [0, 18, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [-0.7, 0] });
    } },
  // 2 ─ "So NEVER… open the door… at night."   (cut to the door on "the door")
  { id: 'rule', line: 'L02',
    shots: [dotCU(14, 0.9, 2), { ...doorWide, dolly: [-0.12, 0, 0.05] }, dotCU(4, 0.8, 0)],
    sfx: [{ at: 'w:door', name: 'creak', gain: 0.25 }],
    act(s, c) {
      const nv = c.w('never'), k = seg(c.t, nv - 0.1, nv + 0.15);
      dot(s, { lean: 6 * k, head: [2, 14 - 14 * k, 0], armR: [lerp(10, 44, k), 12, 0], armL: [lerp(0, 40, k), lerp(14, -10, k), 0] })
        .expr({ eyes: k > 0.5 ? 'wide' : 'half', brows: 'worried', mouth: 'whisper', look: [0, 0] });
      bean(s, { armL: [34, -26, 0], head: [0, 20, 0] }).hold('flash', s.flashG, true, 'L').expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.6, 0] });
    } },
  // 3 ─ KNOCK KNOCK KNOCK.  Light under the door.
  { id: 'knock', dur: 2.1, cuts: 2, focus: DOOR,
    shots: [{ ...doorLow, dolly: [-0.08, 0.02, 0.03] }, { ...twoShot, dolly: [0, 0, -0.08] }],
    sfx: [{ at: 0.12, name: 'knock' }, { at: 0.42, name: 'knock' }, { at: 0.72, name: 'knock' }, { at: 1.06, name: 'sting', gain: 0.5 }],
    act(s, c) {
      const k = seg(c.t, 1.06, 1.3), knockF = [0.12, 0.42, 0.72].some(t => c.t > t && c.t < t + 0.06) ? 1 : 0;
      s.obj('DoorPivot').rotation.y = -0.004 * knockF;
      feet(s, 0); gap(s, 1, false, 0);
      bean(s, { armL: [34, -26, 0], head: [lerp(0, -2, k), lerp(20, -16, k), 0], lift: 0.02 * sin(k * PI) }).hold('flash', s.flashG, true, 'L')
        .expr(k > 0.3 ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.6, 0] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.6, 0] });
      dot(s, { head: [lerp(0, -2, k), lerp(0, -20, k), 0], lift: 0.02 * sin(k * PI) })
        .expr(k > 0.3 ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.6, 0] } : { eyes: 'half', brows: 'worried', mouth: 'flat' });
    } },
  // 4 ─ "Kids? It's Mom. Can you open the door?"   (the light under the door pulses with the voice)
  { id: 'mom', line: 'L03', speaker: 'door', focus: DOOR,
    shots: [{ ...doorLow, pos: [-1.05, 0.42, 0.05] }, { ...fromDoor, focus: 'bean' }],
    act(s, c) {
      gap(s, 1, false, c.level('door'));
      bean(s, { armL: [34, -26, 0], head: [0, -16, 0], lean: 4 }).hold('flash', s.flashG, true, 'L')
        .expr({ eyes: 'open', brows: 'raised', mouth: 'smile', look: [-0.5, 0], blush: 0.3 });
      dot(s, { head: [-2, -20, -4] }).expr({ eyes: 'squint', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0] });
    } },
  // 5 ─ "Mom's home!"  Bean throws off the duvet to go open it
  { id: 'home', line: 'L04', pad: [0.1, 0.25],
    shots: [beanCU(-14, 0.95, 4)],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.45 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0, 0.35));
      bean(s, { lean: 26 * k, twist: -10 * k, head: [10 * k, -10, 0], armL: [lerp(34, 60, k), lerp(-26, 30, k), 0], armR: [60 * k, 30 * k, 0], lift: 0.03 * k }).hold('flash', s.flashG, true, 'L')
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5 });
      dot(s, { head: [0, -20, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o', look: [-0.6, 0] });
    } },
  // 6 ─ "Bean… Mom works the NIGHT shift."   Dottie grabs his arm
  { id: 'night', line: 'L05',
    shots: [{ ...twoShot, pos: [-1.5, 1.0, -0.75], fov: 40 }, dotCU(10, 0.85, 1)],
    sfx: [{ at: 0.02, name: 'thud', gain: 0.5 }, { at: 'w:night', name: 'sting', gain: 0.55 }],
    act(s, c) {
      const g = easeOut(seg(c.t, 0, 0.2)), nt = c.w('night'), k = seg(c.t, nt - 0.2, nt + 0.1);
      dot(s, { twist: -18 * g, lean: 8 * g, head: [0, -26 * g, 0], armR: [lerp(10, 66, g), lerp(12, 58, g), 0], armL: [lerp(0, 30, g), 14, 0] })
        .expr({ eyes: k > 0.5 ? 'shock' : 'wide', brows: 'worried', mouth: 'whisper', look: [-0.8, 0] });
      bean(s, { lean: lerp(26, 6, g), twist: 8 * g, head: [lerp(10, 0, g), lerp(-10, 26, g), 0], armL: [lerp(60, 30, g), lerp(30, 10, g), 0], armR: [lerp(60, 10, g), 14, 0] }).hold('flash', s.flashG, true, 'L')
        .expr(k > 0.3 ? { eyes: 'shock', brows: 'worried', mouth: 'o', look: [0.8, 0] } : { eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.8, 0] });
    } },
  // 7 ─ bzzz… bzzz…  Her phone lights up: Mom calling.
  { id: 'buzz', dur: 2.1, cuts: 2, focus: 'dottie',
    shots: [phoneCU, { ...twoShot, pos: [-1.68, 1.0, -0.9], fov: 40 }],
    sfx: [{ at: 0.08, name: 'buzz' }, { at: 0.9, name: 'buzz' }, { at: 1.72, name: 'buzz', gain: 0.8 }],
    act(s, c) {
      const up = easeOut(seg(c.t, 0.05, 0.5)), ring = [0.08, 0.9, 1.72].some(t => c.t > t && c.t < t + 0.5) ? 1 : 0;
      dot(s, { head: [lerp(0, -18, up), lerp(-26, 0, up), 0], armR: [lerp(66, 74, up), lerp(58, -6, up), 0], armL: [30, 14, 0] })
        .hold('phone', s.phoneG, true).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, 0.5] });
      s.phoneG.rotation.set(-1.25, PI, PI); s.phoneG.position.x = ring ? sin(c.T * 90) * 0.003 : 0; phone(s, 1, ring);
      bean(s, { head: [-14, 30, 0], armL: [30, 10, 0] }).hold('flash', s.flashG, true, 'L').expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.6, 0.4] });
    } },
  // 8 ─ (on speaker) "Hi sweetie! I'm still at work. Is everything okay?"
  { id: 'phone', line: 'L06', speaker: 'phone', focus: 'dottie',
    shots: [{ ...phoneCU, pos: [-1.5, 0.98, -0.98], look: [-1.78, 0.78, -1.58], fov: 42, focus: [-1.74, 0.77, -1.5] }, beanCU(-6, 0.78, 1), dotCU(8, 0.86, 1)],
    sfx: [{ at: 0.02, name: 'click', gain: 0.6 }],
    act(s, c) {
      const wk = c.w('work'), k = seg(c.t, wk - 0.1, wk + 0.4), slow = easeInOut(seg(c.t, wk + 0.2, c.dur));
      dot(s, { head: [lerp(-18, -4, slow), lerp(0, -22, slow), 0], armR: [74, -6, 0], armL: [30, 14, 0], auto: { blink: k < 0.5 } })
        .hold('phone', s.phoneG, true).expr({ eyes: k > 0.5 ? 'shock' : 'wide', brows: 'worried', mouth: k > 0.5 ? 'wobble' : 'o', look: [-0.6 * slow, 0.5 * (1 - slow)] });
      s.phoneG.rotation.set(-1.25, PI, PI); phone(s, 1, c.level('phone'));
      s.phoneScreen.material.emissiveIntensity = 0.9;
      bean(s, { head: [lerp(-14, -2, slow), lerp(30, -14, slow), 0], armL: [30, 10, 0], auto: { blink: k < 0.5 } }).hold('flash', s.flashG, true, 'L')
        .expr({ eyes: k > 0.5 ? 'shock' : 'wide', brows: 'worried', mouth: k > 0.5 ? 'wobble' : 'flat', look: [lerp(0.6, -0.6, slow), 0.4 * (1 - slow)] });
    } },
  // 9 ─ silence. They both turn to the door.  (heartbeat)
  { id: 'turn', dur: 1.9, music: 'stop', inFrame: [],
    shots: [{ ...fromDoor, pos: [-2.05, 1.12, 0.45], fov: 30, dolly: [0.04, -0.03, -0.32], focus: 'dottie' }],
    sfx: [{ at: 0.1, name: 'heartbeat' }, { at: 0.95, name: 'heartbeat' }],
    act(s, c) {
      const k = easeInOut(seg(c.t, 0.15, 1.3));
      dot(s, { head: [-4, lerp(-22, -14, k), 0], armR: [lerp(74, 40, k), lerp(-6, 10, k), 0], armL: [30, 14, 0], auto: { blink: false } })
        .hold('phone', s.phoneG, true).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.2, 0] });
      s.phoneG.rotation.set(-1.25, PI, PI); phone(s, 1, 0);
      bean(s, { head: [-2, lerp(-14, -8, k), 0], armL: [lerp(30, 84, k), lerp(10, -8, k), 0], auto: { blink: false } }).hold('flash', s.flashG, true, 'L')
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.2, 0] });
      flash(s, c.t > 1.25 ? 1 : 0);
    } },
  // 10 ─ (Mom's voice, an octave too deep) "Open… the… DOOR."  The door shakes, the light turns red.
  { id: 'open', line: 'L07', speaker: 'door', music: 'tension', focus: DOOR,
    shots: [{ ...doorWide, dolly: [-0.25, -0.05, 0.25] }, { ...doorWide, pos: [-1.0, 1.15, -0.25], fov: 50, shake: 1 }],
    sfx: [{ at: 'w:door', name: 'rattle' }, { at: 'w:door', name: 'boom', gain: 0.8 }],
    act(s, c) {
      const d = c.w('door'), hit = c.t > d - 0.05, rat = hit ? Math.abs(sin((c.t - d) * 34)) * (1 - 0.5 * seg(c.t, d, c.dur)) : 0;
      gap(s, 1, hit, c.level('door')); feet(s, 0);
      s.obj('DoorPivot').rotation.y = -0.035 * rat;
      huddle(s, c, hit ? 1 : 0.3);
    } },
  // 11 ─ AAAAH!
  { id: 'scream', line: 'L08', also: [{ line: 'L09', at: 0.12 }], music: 'hit', inFrame: [],
    shots: [{ ...twoShot, pos: [-1.76, 1.02, -0.72], fov: 44, shake: 1 }, { ...fromDoor, shake: 0.7, focus: 'bean' }],
    act(s, c) {
      gap(s, 1, true, 0.4); feet(s, 0); s.obj('DoorPivot').rotation.y = -0.03 * Math.abs(sin(c.t * 30)) * (1 - seg(c.t, 0, c.dur));
      const [b, d] = huddle(s, c, 1, [6, 0, 0]);
      b.expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true }); d.expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
    } },
  // 12 ─ silence. The feet under the door step away; the hallway light goes out.
  { id: 'quiet', dur: 2.0, music: 'stop', focus: GAP,
    shots: [{ ...doorLow, pos: [-1.3, 0.24, 0.3], fov: 42, dolly: [-0.06, 0, 0.02] }],
    sfx: [{ at: 0.3, name: 'step', gain: 0.5 }, { at: 0.75, name: 'step', gain: 0.35 }, { at: 1.3, name: 'click', gain: 0.4 }],
    act(s, c) {
      const away = easeInOut(seg(c.t, 0.25, 1.1)), off = c.t > 1.3 ? 0 : 1, flick = c.t > 1.1 && c.t < 1.3 && sin(c.t * 120) > 0 ? 0.3 : 1;
      gap(s, off * flick, false); feet(s, away > 0.95 ? -1 : -0.45 * away);
      huddle(s, c, 0.8, [-4, -14, 0]);
    } },
  // 13 ─ "Is it… gone?"
  { id: 'gone', line: 'L10',
    shots: [beanCU(-6, 0.74, 1)],
    act(s, c) {
      const [b, d] = huddle(s, c, 0.6, [-2, -10, 0]);
      b.expr({ eyes: 'sad', brows: 'worried', mouth: 'wobble', look: [-0.4, 0], sweat: false });
      d.expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', look: [-0.6, 0], sweat: false });
    } },
  // 14 ─ (Dottie's voice, but her mouth never moves) "Yeah… it's gone."
  { id: 'bed', line: 'L11', speaker: 'bed', focus: 'bean',
    shots: [beanCU(-6, 0.78, 1), dotCU(10, 0.8, 0)],
    sfx: [{ at: 'w:gone', name: 'rumble', gain: 0.35 }],
    act(s, c) {
      const rel = easeOut(seg(c.t, 0.3, 1.0));
      bean(s, { side: -2, twist: 6, head: [0, lerp(-6, 6, rel), 0], armL: [lerp(84, 40, rel), -6, 0], armR: [20, 6, 0] }).hold('flash', s.flashG, true, 'L')
        .expr({ eyes: rel > 0.5 ? 'half' : 'sad', brows: 'sad', mouth: rel > 0.5 ? 'smile' : 'flat', look: [0.3, 0] });
      dot(s, { side: 3, twist: -6, head: [0, -4, 0], armR: [60, 50, 0], armL: [40, -10, 0], auto: { blink: false, talk: 0 } })
        .expr({ eyes: c.t > 1.2 ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', look: [c.t > 1.2 ? -0.5 : 0, 0.2], open: 0 });
      flash(s, 1, 0.8);
    } },
  // 15 ─ "That… wasn't me."
  { id: 'notme', line: 'L12', music: 'eerie',
    shots: [dotCU(4, 0.76, 0), { ...twoShot, pos: [-1.76, 1.02, -0.8], fov: 40 }],
    sfx: [{ at: 'w:me', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const m = c.w('me'), k = easeInOut(seg(c.t, m, c.dur));
      dot(s, { side: 3, twist: -6, head: [lerp(0, -12, k), lerp(-14, 0, k), 0], armR: [60, 50, 0], armL: [40, -10, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'whisper', look: [-0.7 * (1 - k), 0.5 * k] });
      bean(s, { side: -2, twist: 6, head: [lerp(0, -12, k), lerp(26, 0, k), 0], armL: [lerp(40, 60, k), -6, 0], armR: [20, 6, 0], auto: { blink: false } }).hold('flash', s.flashG, true, 'L')
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [0.7 * (1 - k), 0.5 * k] });
      flash(s, 1, 0.6);
    } },
  // 16 ─ Two eyes rise behind the foot of the bed… and it grins.  (hard cut to black → loops to "In this town…")
  { id: 'eyes', dur: 2.6, cuts: 2, focus: [FOOT[0], 0.6, FOOT[2]], inFrame: [],
    shots: [{ ...overKids, dolly: [0, -0.02, 0.1] }, { pos: [-1.78, 0.9, -1.35], look: [-1.78, 0.6, -0.17], fov: 30, dolly: [0, -0.03, 0.25], focus: [FOOT[0], 0.62, FOOT[2]] }],
    sfx: [{ at: 0.35, name: 'creak', gain: 0.3 }, { at: 0.9, name: 'sting' }, { at: 1.4, name: 'boom' }],
    act(s, c) {
      const rise = easeOut(seg(c.t, 0.2, 1.0)), open = backOut(seg(c.t, 0.85, 1.05)), grin = easeOut(seg(c.t, 1.45, 1.75)), end = c.t > c.dur - 0.25;
      s.monster.visible = true; s.monster.position.y = lerp(0.22, 0.6, rise);
      s.eyes.forEach(e => e.scale.set(1.25, Math.max(0.04, open) * 0.7, 0.5));
      s.grin.forEach(g => { g.visible = grin > 0; g.scale.set(1, grin, 1); });
      s.eyeGlow.intensity = 0.25 * open;
      dot(s, { side: 3, twist: -6, head: [-14, 0, 0], armR: [60, 50, 0], armL: [40, -10, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [0, 0.6] });
      bean(s, { side: -2, twist: 6, head: [-14, 0, 0], ...aimDoor, armL: [60, -6, 0], auto: { blink: false } }).hold('flash', s.flashG, true, 'L').expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [0, 0.6] });
      flash(s, 0); s.flashLens.material.emissiveIntensity = 4;
      if (end) s.renderer.toneMappingExposure = 0;                      // hard cut to black on the last frames
    } },
];
