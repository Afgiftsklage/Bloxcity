// EP06 — "NEVER eat the last slice of cake at 3 AM"  (EP01/EP04/EP05 recipe — toy characters, night, ~65 s, Mom catches them — in a NEW set: the kitchen)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, vt, w('word') -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Kitchen is 4.8 x 4.8 m (blender/build_ep06.py).  Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

export const set = {
  model: 'kitchen.glb',
  noCast: /^(Skirting|Wall_|Ceiling|MoonGlass|Moon|Star|DoorGlow|CeilingLamp|HoodLight|FridgeLamp|Flame|WinFrame|Curtain|Backsplash|Calendar|LightSwitch|DoorLiner|FridgeLiner)/,
  materials(m) { m.plate?.color.set('#d9d4ca'); m.kwall?.color.set('#ffe3a6'); m.ktile?.color.set('#fff4ea'); m.kwood?.color.set('#ffe9d2'); },
};

// ---- blocking marks (see blender/build_ep06.py)
const FX = 1.72, FZ = -1.98, FRONT = -1.59;                     // fridge centre / front plane
const HOOK = [0.72, 0.55];                                      // Bean whispering to camera, the fridge behind him
const AT_FRIDGE = [1.55, -1.08];                                // Bean in front of the fridge
const NEAR_TABLE = [0.42, 0.72];                                // Bean next to the tablecloth
const DOT_UNDER = [-0.3, -0.12], DUY = -0.30 * 1.12 + 0.07;     // Dottie sitting on the floor under the table, slippers sticking out the front
const CHAIR_R = [-0.05, -0.85], CHAIR_L = [-0.65, -0.85], SEAT = 0.475;   // chairs behind the table: Bean right, Dottie left, both facing the camera
const CREAK = [1.25, -0.45];
const DOOR = [-1.8, 1.05];
const PLATE = [FX, 0.69, FZ + 0.05];
const CLOTH = [-0.35, 0.36, 0.15];                              // front of the tablecloth
const SLIPPERS = [-0.3, 0.08, 0.27];
const CLOCK = [-0.82, 1.03, -2.3];
const CAKE = [-0.33, 0.95, -0.45];
const TO_DOOR_B = -43, TO_DOOR_D = -31;                         // head yaw from each chair to the hallway door
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const along = (pts, u) => {          // position + heading along a polyline
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = sat(u) * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  return { p: mix2(pts[i], pts[i + 1], L[i] ? d / L[i] : 0), h: faceTo(pts[i], pts[i + 1]) };
};
const sin = Math.sin, PI = Math.PI;
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const TO_TABLE = faceTo(AT_FRIDGE, [CLOTH[0], CLOTH[2]]);      // body heading from the fridge to the tablecloth

// ---- shared camera setups
const beanCU = (yaw = -8, dist = 0.95, pitch = 3) => ({ on: 'bean', dist, yaw, pitch });
const dotCU = (yaw = 10, dist = 0.9, pitch = 2) => ({ on: 'dottie', dist, yaw, pitch });
const fridgePOV = { pos: [1.64, 0.8, -1.72], look: 'bean', fov: 50, focus: 'bean' };                          // from inside the fridge, past the plate
const plateCU = { pos: [1.6, 0.98, -1.42], look: [1.72, 0.69, -1.93], fov: 32, focus: PLATE };
const tableWide = { pos: [0.5, 0.62, 1.75], look: [-0.35, 0.4, 0.05], fov: 40, focus: CLOTH };
const tableLow = { pos: [-0.1, 0.22, 0.95], look: [-0.36, 0.3, 0.1], fov: 40, focus: CLOTH };
const slippersCU = { pos: [0.12, 0.24, 0.82], look: [-0.3, 0.08, 0.24], fov: 34, focus: SLIPPERS };
const twoShot = { pos: [-0.35, 1.4, 1.35], look: [-0.35, 1.02, -0.6], fov: 46 };
const cakeCU = { pos: [-0.2, 1.15, 0.2], look: CAKE, fov: 40, focus: CAKE };

// ---- props built in code (setup runs once)
export function setup(s) {
  // the hood light is the warm practical; the fridge gets a cold interior light that floods the room when the door opens
  s.practical.position.set(-0.82, 1.5, -2.05);
  s.fridgeSpot = s.addLight('spot', { color: '#dcefff', angle: 0.95, penumbra: 0.9, distance: 7, pos: [FX, 1.18, FZ - 0.1], target: [FX - 0.3, 0.55, 1.5] });
  s.fridgeFill = s.addLight('point', { color: '#e6f4ff', distance: 1.2, pos: [FX - 0.25, 1.15, FZ - 0.2] });
  // glowing monster eyes behind the tablecloth flap
  // glowing monster eyes peeking through two holes in the tablecloth flap (children of the flap, so they "chew" with it)
  s.eyes = s.prim('group', [], { parent: s.obj('ClothFrontPivot'), pos: [0.06, -0.22, 0.006] });
  for (const x of [-0.075, 0.075]) {
    s.prim('sphere', [0.05], { color: '#050307', rough: 1, parent: s.eyes, pos: [x, 0, 0], cast: false }).geometry.scale(1, 0.85, 0.12);
    s.prim('sphere', [0.036], { color: '#ffe45c', emissive: '#ffe45c', ei: 3.2, parent: s.eyes, pos: [x, -0.004, 0.004], cast: false }).geometry.scale(1, 0.75, 0.25);
    s.prim('box', [0.012, 0.034, 0.006], { color: '#111', parent: s.eyes, pos: [x, -0.004, 0.012], cast: false });
  }
  // forks (Dottie's evidence, Mom's dessert)
  const fork = () => { const g = s.prim('group', [], {}); s.prim('box', [0.014, 0.13, 0.006], { color: '#c9ced6', metal: 0.8, rough: 0.3, parent: g, pos: [0, 0.04, 0] });
    for (const x of [-0.01, 0, 0.01]) s.prim('box', [0.004, 0.04, 0.005], { color: '#c9ced6', metal: 0.8, rough: 0.3, parent: g, pos: [x, 0.125, 0] });
    s.prim('box', [0.03, 0.02, 0.02], { color: '#ff9ec4', rough: 0.5, parent: g, pos: [0, 0.135, 0.008] }); s.scene.remove(g); return g; };
  s.fork = { dottie: fork(), mom: fork() };
  // Bean's sprinkle jar (a hand copy: the table's SprinkleJar stays put and hides while he holds this one)
  s.jar = s.prim('group', []); s.prim('cyl', [0.04, 0.04, 0.12], { color: '#c9e4f2', rough: 0.15, parent: s.jar, pos: [0, 0.06, 0] });
  s.prim('cyl', [0.042, 0.042, 0.025], { color: '#ff5fb4', rough: 0.5, parent: s.jar, pos: [0, 0.13, 0] }); s.scene.remove(s.jar);
  // bunny slippers on Dottie's feet: white-pink shoes + ears + nose
  for (const leg of [s.dottie.legL, s.dottie.legR]) {
    leg.traverse(o => { if (o.isMesh && /Shoe/.test(o.name + (o.parent?.name || ''))) { o.material = o.material.clone(); o.material.color.set('#fff0f6'); o.material.roughness = 1; o.material.map = null; } });
    for (const x of [-0.028, 0.028]) { s.prim('box', [0.024, 0.014, 0.085], { color: '#fff0f6', rough: 1, parent: leg, pos: [x, -0.225, 0.1], rot: [-0.35, 0, x * 6] }); s.prim('box', [0.012, 0.016, 0.06], { color: '#ff8fc4', rough: 1, parent: leg, pos: [x, -0.218, 0.104], rot: [-0.35, 0, x * 6] }); }
    s.prim('sphere', [0.012], { color: '#ff5fa2', rough: 0.6, parent: leg, pos: [0, -0.255, 0.098] });
  }
  // split Dottie's meshes so only her legs show while she hides under the table
  s.dotLegs = new Set(); for (const leg of [s.dottie.legL, s.dottie.legR]) leg.traverse(o => { if (o.isMesh) s.dotLegs.add(o); });
  s.dotRest = []; s.dottie.group.traverse(o => { if (o.isMesh && !s.dotLegs.has(o)) s.dotRest.push(o); });
  // flour cloud + sprinkle rain (small particles; posed per frame)
  s.flour = Array.from({ length: 26 }, (_, i) => s.prim('sphere', [0.03 + (i % 4) * 0.012], { color: '#fbf7ef', rough: 1, cast: false, visible: false }));
  const SC = ['#E4572E', '#17BEBB', '#FFC914', '#76B041', '#FF5FB4', '#FFFFFF'];
  s.sprinkles = Array.from({ length: 34 }, (_, i) => s.prim('box', [0.016, 0.006, 0.006], { color: SC[i % 6], rough: 0.5, cast: false, visible: false }));
  // a gingham pattern on the tablecloth
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(214,52,60,0.55)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 32, 0, 32, 256); g.fillRect(0, i * 32, 256, 32); }
  const cloth = s.mats.cloth;
  if (cloth) { const tex = new (Object.getPrototypeOf(s.clockTex).constructor)(cv); tex.colorSpace = s.clockTex.colorSpace; tex.wrapS = tex.wrapT = 1000; tex.repeat.set(9, 9); cloth.map = tex; cloth.color.set('#ffffff'); cloth.needsUpdate = true; }
}

// state that depends on how far the story is (pure function of the beat index, so frames can render in any order)
const ORDER = ['hook', 'tiptoe', 'creak', 'clock', 'open', 'empty', 'gone', 'chomp', 'yum', 'chewing', 'monster', 'slippers', 'reveal', 'poisoned', 'mycake', 'deal', 'dealyes', 'bake', 'sprinkles', 'perfect', 'lights', 'mom', 'scream', 'outro'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  s.setClock(i > I.clock || (i === I.clock && c.t > 0.72) ? '3:00' : '2:59');
  s.obj('FridgeSlice').visible = false;                          // somebody already ate it…
  // fridge door + its light
  const open = i > I.open ? 1 : i === I.open ? easeOut(seg(c.t, c.w('hello') - 0.25, c.w('hello') + 0.15)) : 0;
  setFridge(s, open);
  // tablecloth flap, monster eyes, Dottie under the table
  const hiding = i < I.reveal || (i === I.reveal && c.t < 0.4);
  const under = i < I.bake;
  s.eyes.visible = i >= I.chomp && hiding;
  s.obj('ClothFrontPivot').rotation.x = i >= I.reveal && under ? -rad(i === I.reveal ? 100 * backOut(seg(c.t, 0.25, 0.5)) : 100) : 0;
  s.dottie.group.visible = true;
  if (under) {
    s.dottie.at(DOT_UNDER[0], DOT_UNDER[1], 0, DUY).sit().pose({ torso: [14, 0, 0], head: [-6, 0, 0] });
    for (const m of s.dotRest) m.visible = !hiding;
  } else dotChair(s);
  s.bean.group.visible = true;
  s.mom.hide();
  // baking props
  const baking = i >= I.bake;
  s.obj('FruitBowl').visible = !baking; for (let k = 0; k < 3; k++) s.obj('Fruit' + k).visible = !baking;
  for (const n of ['Bowl', 'FlourBag', 'SprinkleJar', 'Eggs']) s.obj(n).visible = baking && i < I.outro;
  s.obj('NewCake').visible = i >= I.sprinkles; s.obj('NewCake').position.set(CAKE[0], 0.728, CAKE[2]);
  s.obj('Bowl').position.set(-0.62, 0.728, -0.42); s.obj('Eggs').position.set(-0.78, 0.728, -0.12); s.obj('FlourBag').position.set(0.05, 0.728, -0.15); s.obj('SprinkleJar').position.set(-0.1, 0.728, -0.05);
  for (let k = 0; k < 3; k++) s.obj('Flame' + k).visible = i >= I.perfect;
  if (i > I.lights) { s.setLights(1); s.setDoor(1); }
}
function setFridge(s, open) {
  s.obj('FridgePivot').rotation.y = rad(100) * open;
  s.fridgeSpot.intensity = 3 * open * (s.lit ? 0.5 : 1); s.fridgeFill.intensity = 0.12 * open;
  if (s.mats.fridgelamp) s.mats.fridgelamp.emissiveIntensity = 0.02 + 1.5 * open;
}
function dotChair(s, p = {}) {
  return s.dottie.at(CHAIR_L[0], CHAIR_L[1], p.facing ?? 8, SEAT).pose({ torso: [p.lean ?? 10, 0, 0], head: p.head ?? [-14, 0, 0], arms: [40, -10, 0] });
}
function beanChair(s, p = {}) {
  return s.bean.at(CHAIR_R[0], CHAIR_R[1], p.facing ?? -8, SEAT).pose({ torso: [p.lean ?? 10, 0, 0], head: p.head ?? [-14, 0, 0], arms: [40, -10, 0] });
}
function beanFridge(s, p = {}) {
  return s.bean.at(AT_FRIDGE[0], AT_FRIDGE[1], p.facing ?? 180).pose({ head: p.head ?? [0, 0, 0], torso: [p.lean ?? 0, p.twist ?? 0, p.side ?? 0] });
}
function walkPose(ch, ph, amt = 1, tip = 0) {          // simple walk cycle; tip = tiptoe (high knees, hands up)
  const k = sin(ph);
  return ch.pose({ legL: k * (28 + 22 * tip) * amt + 18 * tip * Math.max(0, k), legR: -k * (28 + 22 * tip) * amt + 18 * tip * Math.max(0, -k),
    armL: [lerp(-k * 26, 60, tip) * amt, lerp(6, 22, tip), 0], armR: [lerp(k * 26, 60, tip) * amt, lerp(6, 22, tip), 0], lift: Math.abs(k) * 0.025 * amt });
}
const flapTalk = (s, c, amp = 1) => {                  // the tablecloth flap "chews" with the monster's voice
  const l = c.level('ghost'), f = s.obj('ClothFrontPivot');
  f.rotation.x = -rad((14 + 34 * l) * amp + 6 * sin(c.T * 13) * l);
  s.eyes.position.y = -0.22 + 0.01 * l * sin(c.T * 17);
  s.eyes.scale.setScalar(1 + 0.12 * l);
};
function momAtDoor(s) { s.mom.group.visible = true; return s.mom.at(DOOR[0], DOOR[1], 118); }
function forkIn(ch, fork, f = 60) { ch.hold('fork', fork, true, 'R'); fork.position.set(0, -0.27, 0.05); fork.rotation.set(rad(f) - PI / 2, 0, 0); return ch; }
function poseFlour(s, t0, t) {                          // a puff of flour from the bowl
  const k = seg(t, t0, t0 + 1.2), b = [-0.62, 0.84, -0.42];
  s.flour.forEach((p, i) => { if (k <= 0 || k >= 1) return; p.visible = true; const a = i * 2.39, r = (0.04 + 0.22 * easeOut(k)) * (0.5 + (i % 5) * 0.14);
    p.position.set(b[0] + Math.cos(a) * r, b[1] + 0.05 + 0.3 * easeOut(k) * (0.4 + (i % 3) * 0.3), b[2] + Math.sin(a) * r * 0.8); p.scale.setScalar((0.5 + 0.7 * k) * (1 - 0.6 * seg(k, 0.7, 1))); });
}
function poseSprinkles(s, t, on) {                      // sprinkle rain from the jar in Bean's hand onto the cake
  s.sprinkles.forEach((p, i) => { if (!on) return; const ph = ((t * 1.6 + i * 0.137) % 1); p.visible = true;
    p.position.set(CAKE[0] + 0.08 + sin(i * 3.1) * 0.08, 1.12 - ph * 0.32, CAKE[2] + Math.cos(i * 2.3) * 0.08); p.rotation.set(i + t * 9, i * 2, t * 7); });
}

export const beats = [
  // 1 ─ HOOK: Bean in the dark kitchen, whispering to camera, the fridge glowing behind him
  { id: 'hook', line: 'L01', music: 'sneak', focus: 'bean',
    shots: [beanCU(-4, 0.98, 2), { on: 'bean', dist: 1.0, yaw: -30, pitch: 6 }, beanCU(-12, 0.7, -2)],
    sfx: [{ at: 'w:last', name: 'pop', gain: 0.5 }, { at: 'w:mine', name: 'shimmer', gain: 0.6 }],
    act(s, c) {
      const fr = c.w('fridge'), mine = c.w('mine'), pt = seg(c.t, fr - 0.3, fr) * (1 - seg(c.t, fr + 0.7, fr + 1)), k = seg(c.t, mine - 0.15, mine + 0.2);
      s.bean.at(HOOK[0], HOOK[1], -8).pose({ torso: [8, 0, 0], head: [4, sin(c.t * 2.2) * 8 * (1 - k) + 30 * pt, 6 * k],
        armR: [lerp(lerp(10, 80, pt), 30, k), lerp(-10, -40, pt), 0], armL: [lerp(0, 120, k), lerp(10, 20, k), 0] })
        .expr({ eyes: k > 0.5 ? 'half' : 'open', brows: k > 0.5 ? 'raised' : 'worried', mouth: k > 0.5 ? 'smirk' : 'whisper', look: [pt * 0.6, 0], blush: 0.3 });
    } },
  // 2 ─ "Tiptoe… tiptoe… don't wake up Mom."  big sneaky steps toward the fridge
  { id: 'tiptoe', line: 'L02',
    shots: [{ pos: [1.0, 1.25, 1.65], look: 'bean', fov: 46, track: true, focus: 'bean' }, { pos: [-0.35, 0.45, 0.95], look: 'bean', fov: 40, track: true, focus: 'bean' }],
    sfx: [{ at: 'w:tiptoe', name: 'step', gain: 0.5 }, { at: 0.68, name: 'step', gain: 0.5 }, { at: 1.3, name: 'step', gain: 0.5 }, { at: 'w:mom', name: 'step', gain: 0.4 }],
    act(s, c) {
      const u = easeInOut(seg(c.t, 0.05, c.dur - 0.2)), bp = along([HOOK, [1.1, 0.05], CREAK], u), mm = c.w('mom');
      walkPose(s.bean.at(bp.p[0], bp.p[1], bp.h), c.t * 4.6, u < 0.98 ? 1 : 0, 1).pose({ torso: [14, 0, 0], head: [4, c.t > mm - 0.4 ? -40 * seg(c.t, mm - 0.4, mm) : 0, 0] })
        .expr({ eyes: 'half', brows: 'raised', mouth: c.t > mm - 0.3 ? 'whisper' : 'smirk', look: [c.t > mm - 0.4 ? -0.6 : 0, 0] });
    } },
  // 3 ─ CREAK. He freezes mid-step and checks the hallway door.
  { id: 'creak', dur: 1.3, focus: 'bean',
    shots: [{ pos: [0.55, 0.88, 0.8], look: [1.25, 0.72, -0.45], fov: 38, shake: 0.3, focus: 'bean' }],
    sfx: [{ at: 0.08, name: 'creak', gain: 0.8 }],
    act(s, c) {
      const turn = easeOut(seg(c.t, 0.15, 0.5)) * (1 - easeInOut(seg(c.t, 0.95, 1.25)));
      s.bean.at(CREAK[0], CREAK[1], lerp(150, 330, easeOut(seg(c.t, 0.1, 0.4)))).pose({ head: [0, -20 * turn, 0], torso: [10, 0, 0] }).pose({ legL: 40, legR: -8, armL: [60, 30, 0], armR: [60, 30, 0], auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.7 * turn, 0] });
    } },
  // 4 ─ the oven clock turns 3:00
  { id: 'clock', dur: 1.4, focus: CLOCK,
    shots: [{ pos: [-0.6, 1.2, -1.45], look: CLOCK, fov: 34, dolly: [0.0, -0.01, -0.12] }],
    sfx: [{ at: 0.05, name: 'tick' }, { at: 0.4, name: 'tick' }, { at: 0.72, name: 'ding' }],
    act(s, c) {
      beanFridge(s).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      const k = seg(c.t, 0.72, 0.95), pop = 1 + 0.16 * sin(k * PI); s.obj('ClockFace').scale.set(pop, pop, 1);
    } },
  // 5 ─ "Hello, beautiful…"  the fridge door swings open, cold light floods his face (seen from inside the fridge)
  { id: 'open', line: 'L03', focus: 'bean', pad: [0.45, 0.3],
    shots: [fridgePOV],
    sfx: [{ at: 0.18, name: 'pop', gain: 0.4 }, { at: 0.3, name: 'shimmer', gain: 0.7 }],
    act(s, c) {
      const h = c.w('hello'), reach = seg(c.t, 0.0, h - 0.25), pull = seg(c.t, h - 0.25, h + 0.1);
      beanFridge(s, { lean: 6 * (1 - pull), head: [8, 0, 0] }).pose({ armR: [lerp(10, 80, reach) - 30 * pull, lerp(0, 18, reach), 0], armL: [lerp(0, 40, pull), 30 * pull, 0] })
        .expr(pull > 0.5 ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6, look: [0, -0.2] } : { eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 6 ─ the plate: only crumbs and a fork
  { id: 'empty', dur: 1.3, focus: PLATE,
    shots: [{ ...plateCU, dolly: [0.0, -0.02, -0.12] }],
    sfx: [{ at: 0.15, name: 'sting', gain: 0.5 }, { at: 0.2, name: 'wah', gain: 0.7 }],
    act(s, c) { beanFridge(s, { head: [-20, 0, 0], lean: 10 }).pose({ armL: [40, 30, 0], armR: [50, 18, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o' }); } },
  // 7 ─ "WHAT?! My cake is GONE!"
  { id: 'gone', line: 'L04', music: 'stop',
    shots: [{ ...fridgePOV, look: [1.55, 0.6, -1.08], fov: 62, shake: 0.6 }, beanCU(10, 0.85, 3)],
    sfx: [{ at: 0.02, name: 'boom', gain: 0.5 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0.0, 0.25));
      beanFridge(s, { facing: lerp(180, 0, easeInOut(seg(c.t, 0.9, 1.2))), lean: -10 * k, head: [10 * k, sin(c.t * 9) * 8 * seg(c.t, 1.3, 2), 0] }).pose({ armL: [lerp(0, 165, k), lerp(10, -20, k), 0], armR: [lerp(0, 165, k), lerp(10, -20, k), 0], lift: 0.05 * sin(seg(c.t, 0, 0.3) * PI), auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
    } },
  // 8 ─ chomp… chomp… the tablecloth twitches, two glowing eyes
  { id: 'chomp', dur: 1.5, focus: CLOTH, music: 'spooky',
    shots: [{ ...tableWide, dolly: [-0.05, 0, -0.14] }],
    sfx: [{ at: 0.15, name: 'chomp', gain: 0.8 }, { at: 0.75, name: 'chomp', gain: 0.8 }, { at: 0.2, name: 'rumble', gain: 0.5 }],
    act(s, c) {
      const ch = Math.max(sin(seg(c.t, 0.12, 0.42) * PI), sin(seg(c.t, 0.72, 1.02) * PI));
      s.obj('ClothFrontPivot').rotation.x = -rad(10 + 22 * ch); s.eyes.scale.set(1, Math.max(0.05, backOut(seg(c.t, 0.3, 0.55))), 1);
      beanFridge(s, { facing: TO_TABLE, head: [0, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'flat' });
    } },
  // 9 ─ the table speaks: "Mmm… delicious… cake."
  { id: 'yum', line: 'L05', speaker: 'ghost', focus: CLOTH,
    shots: [tableLow, { on: 'bean', dist: 0.92, yaw: 40, pitch: 2, focus: 'bean' }, { ...tableWide, pos: [0.3, 0.5, 1.3], fov: 36 }],
    sfx: [{ at: 'w:cake', name: 'chomp', gain: 0.6 }],
    act(s, c) {
      flapTalk(s, c, 1.2);
      beanFridge(s, { facing: TO_TABLE, side: tremble(c, 0.4) }).pose({ armL: [60, 20, 0], armR: [60, 20, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true });
    } },
  // 10 ─ "Why is the table… CHEWING?"
  { id: 'chewing', line: 'L06',
    shots: [{ on: 'bean', dist: 0.92, yaw: 30, pitch: 3 }, { ...tableLow, pos: [0.1, 0.3, 0.8] }],
    sfx: [{ at: 'w:chewing', name: 'chomp', gain: 0.7 }],
    act(s, c) {
      const ch = c.w('chewing'); s.obj('ClothFrontPivot').rotation.x = -rad(12 + 26 * Math.abs(sin((c.t - ch) * 12)) * seg(c.t, ch, ch + 0.1));
      beanFridge(s, { facing: TO_TABLE, side: tremble(c, 0.5), lean: -6 }).pose({ armL: [70, 30, 0], armR: [70, 30, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true });
    } },
  // 11 ─ "I am the FRIDGE MONSTER… bring me MORE cake."
  { id: 'monster', line: 'L07', speaker: 'ghost', focus: CLOTH,
    shots: [{ ...tableWide, pos: [0.25, 0.5, 1.25], fov: 38 }, { on: 'bean', dist: 0.88, yaw: 40, pitch: 1, focus: 'bean' }, tableLow],
    sfx: [{ at: 'w:monster', name: 'rumble', gain: 0.7 }, { at: 'w:more', name: 'chomp', gain: 0.6 }],
    act(s, c) {
      flapTalk(s, c, 1.4);
      const g = c.w('bring'), cower = seg(c.t, g - 0.2, g + 0.2);
      beanFridge(s, { facing: TO_TABLE, head: [lerp(0, 10, cower), 0, 0], lean: -12 * cower, side: tremble(c, 0.6) }).pose({ armL: [lerp(60, 120, cower), 30, 0], armR: [lerp(60, 120, cower), 30, 0], auto: { blink: false } })
        .expr({ eyes: 'wince', brows: 'worried', mouth: 'wobble', sweat: true });
    } },
  // 12 ─ "Wait… why does the monster wear DOTTIE'S bunny slippers?"  (he creeps closer)
  { id: 'slippers', line: 'L08',
    shots: [{ pos: [1.3, 1.0, 1.35], look: 'bean', fov: 44, track: true, focus: 'bean' }, slippersCU, { on: 'bean', dist: 0.8, yaw: 60, pitch: 2 }],
    sfx: [{ at: 'w:dotties', name: 'pop', gain: 0.5 }, { at: 'w:slippers', name: 'squeak', gain: 0.6 }],
    act(s, c) {
      const d = c.w('dotties'), u = easeInOut(seg(c.t, 0.0, Math.max(0.6, d - 0.6))), bp = along([AT_FRIDGE, [1.1, 0.1], NEAR_TABLE], u), down = seg(c.t, d - 0.5, d - 0.1);
      const facing = u < 1 ? bp.h : faceTo(NEAR_TABLE, [SLIPPERS[0], SLIPPERS[2]]);
      walkPose(s.bean.at(bp.p[0], bp.p[1], lerp(bp.h, facing, seg(c.t, d - 0.8, d - 0.4))), c.t * 9, u < 0.98 ? 0.7 : 0).pose({ head: [lerp(0, -20, down), 0, 0], torso: [8 * down, 0, 0] })
        .expr({ eyes: down > 0.5 ? 'squint' : 'half', brows: 'skeptic', mouth: 'flat', look: [0, -0.4 * down] });
      const wig = seg(c.t, d, d + 0.2); s.dottie.legL.rotation.z += sin(c.T * 9) * 0.06 * wig; s.dottie.legR.rotation.z -= sin(c.T * 9) * 0.06 * wig;
    } },
  // 13 ─ he yanks the tablecloth up: Dottie, covered in frosting, fork in hand
  { id: 'reveal', dur: 1.4, inFrame: [],
    shots: [{ pos: [-0.8, 0.55, 1.45], look: [-0.25, 0.4, -0.05], fov: 46, dolly: [0.05, 0, -0.12], focus: 'dottie' }],
    sfx: [{ at: 0.28, name: 'whoosh' }, { at: 0.4, name: 'pop' }, { at: 0.55, name: 'wah', gain: 0.8 }],
    act(s, c) {
      const yank = seg(c.t, 0.15, 0.4), off = c.t >= 0.4;
      s.bean.at(NEAR_TABLE[0], NEAR_TABLE[1], faceTo(NEAR_TABLE, [SLIPPERS[0], SLIPPERS[2]])).pose({ torso: [lerp(20, -6, yank), 0, 0], armL: [lerp(40, 150, yank), 10, 0], armR: [lerp(40, 150, yank), 10, 0], head: [-10, 0, 0] })
        .expr(off ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : { eyes: 'squint', brows: 'skeptic', mouth: 'flat' });
      if (!off) s.obj('ClothFrontPivot').rotation.x = -rad(20 * yank);
      else forkIn(s.dottie, s.fork.dottie, 70).pose({ armR: [70, -10, 0], squash: 1 - 0.1 * sin(seg(c.t, 0.4, 0.7) * PI), head: [10, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'o', frosting: true });
    } },
  // 14 ─ "Uh… hi! I was just… checking if it was poisoned?"
  { id: 'poisoned', line: 'L09', music: 'comedy',
    shots: [dotCU(8, 0.9, 0), { on: 'bean', dist: 0.95, yaw: 70, pitch: -4 }, dotCU(-14, 0.78, -4)],
    sfx: [{ at: 'w:hi', name: 'plink', note: 2 }, { at: 'w:poisoned', name: 'boing', gain: 0.4 }],
    act(s, c) {
      const hi = c.w('hi'), ck = c.w('checking'), wave = c.t > hi && c.t < hi + 0.8 ? sin((c.t - hi) * 24) * 16 : 0, w1 = seg(c.t, hi - 0.1, hi + 0.1) * (1 - seg(c.t, hi + 0.8, hi + 1));
      const fk = c.t > ck ? 30 * Math.abs(sin((c.t - ck) * 9)) : 0;
      forkIn(s.dottie, s.fork.dottie, 70).pose({ armR: [70 + fk, -10, 0], armL: [20 * w1 + 10, 96 * w1 + wave + 10, 0], head: [10, 0, c.t < hi ? -8 : 8] })
        .expr({ eyes: c.t < hi ? 'wide' : 'open', brows: c.t > ck ? 'worried' : 'raised', mouth: 'teeth', sweat: true, blush: 0.4, frosting: true, look: [c.t < hi ? sin(c.t * 9) * 0.8 : 0, 0] });
      s.bean.at(NEAR_TABLE[0], NEAR_TABLE[1], faceTo(NEAR_TABLE, [DOT_UNDER[0], DOT_UNDER[1]])).pose({ head: [-14, 0, 0], armL: [20, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat' });
    } },
  // 15 ─ "DOTTIE! That was MY cake!"
  { id: 'mycake', line: 'L10',
    shots: [{ ...beanCU(70, 0.9, -2), shake: 0.4 }, dotCU(4, 0.82, 0)],
    sfx: [{ at: 'w:my', name: 'thud' }, { at: 'w:my', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const th = c.w('that'), pt = seg(c.t, th - 0.1, th + 0.15);
      s.bean.at(NEAR_TABLE[0], NEAR_TABLE[1], faceTo(NEAR_TABLE, [DOT_UNDER[0], DOT_UNDER[1]])).pose({ torso: [10 * pt, 0, 0], head: [-10, 0, 0], armR: [lerp(30, 84, pt), lerp(10, -10, pt), 0], armL: [20, 40 * pt, 0], lift: 0.05 * sin(seg(c.t, 0, 0.25) * PI) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: c.t < th ? 'scream' : 'frown' });
      forkIn(s.dottie, s.fork.dottie, 70).pose({ squash: 0.95, head: [0, 0, 0] }).expr({ eyes: 'wince', brows: 'worried', mouth: 'teeth', frosting: true });
    } },
  // 16 ─ "Shh! I'll bake you a NEW one… if you don't tell Mom."
  { id: 'deal', line: 'L11',
    shots: [dotCU(10, 0.88, 0), { pos: [-0.95, 0.7, 1.3], look: [-0.25, 0.45, -0.1], fov: 44, focus: 'dottie' }, dotCU(-6, 0.8, -2)],
    sfx: [{ at: 'w:new', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const m = c.w('if'), sh = 1 - seg(c.t, 0.6, 0.8), offer = smooth(seg(c.t, 0.9, 1.3)), lean = seg(c.t, m - 0.2, m + 0.2);
      forkIn(s.dottie, s.fork.dottie, lerp(70, 40, offer)).pose({ torso: [14 + 6 * lean, 0, 0], head: [10, 12 * lean, -6 * sh], armL: [lerp(120, 40, 1 - sh), -34 * sh + 30 * offer, 0], armR: [lerp(70, 40, offer), 0, 0] })
        .expr({ eyes: sh > 0.5 ? 'wide' : 'half', brows: sh > 0.5 ? 'worried' : 'raised', mouth: sh > 0.5 ? 'whisper' : 'smirk', frosting: true });
      s.bean.at(NEAR_TABLE[0], NEAR_TABLE[1], faceTo(NEAR_TABLE, [DOT_UNDER[0], DOT_UNDER[1]])).pose({ head: [-14, 0, 6 * offer], armL: [20, 0, 0] })
        .expr(offer > 0.5 ? { eyes: 'open', brows: 'raised', mouth: 'smirk' } : { eyes: 'half', brows: 'angry', mouth: 'flat' });
    } },
  // 17 ─ "Deal!"
  { id: 'dealyes', line: 'L12', pad: [0.08, 0.4],
    shots: [beanCU(60, 0.82, 0)],
    sfx: [{ at: 0.1, name: 'kaching', gain: 0.6 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0, 0.25));
      s.bean.at(NEAR_TABLE[0], NEAR_TABLE[1], faceTo(NEAR_TABLE, [DOT_UNDER[0], DOT_UNDER[1]])).pose({ head: [-6, 0, 0], armL: [lerp(30, 150, k), 20, 0], lift: 0.04 * sin(seg(c.t, 0, 0.3) * PI) })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
      forkIn(s.dottie, s.fork.dottie, 40).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', frosting: true });
    } },
  // 18 ─ baking at 3 AM: on the chairs, eggs, whisking, a cloud of flour
  { id: 'bake', dur: 2.2,
    shots: [{ ...twoShot, focus: 'dottie' }, { pos: [-0.42, 1.18, 0.2], look: [-0.62, 0.86, -0.42], fov: 42, focus: [-0.62, 0.86, -0.42] }],
    sfx: [{ at: 0.15, name: 'pop', gain: 0.5 }, { at: 0.5, name: 'whoosh', gain: 0.5 }, { at: 0.55, name: 'thud', gain: 0.4 }, { at: 1.2, name: 'pop', gain: 0.5 }],
    act(s, c) {
      const wh = sin(c.t * 24) * 14, poof = seg(c.t, 0.55, 0.8);
      dotChair(s).pose({ armR: [70 + wh, -20, 0], armL: [60, -10, 0], head: [-10, 0, 0] }).expr(poof > 0 && c.t < 1.5 ? { eyes: 'closed', brows: 'raised', mouth: 'o', frosting: true } : { eyes: 'happy', brows: 'raised', mouth: 'grin', frosting: true });
      beanChair(s).pose({ armL: [lerp(60, 130, poof), 10, 0], armR: [lerp(60, 130, poof), 10, 0], head: [-6, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.4 });
      poseFlour(s, 0.55, c.t);
    } },
  // 19 ─ "More sprinkles… MORE SPRINKLES!"
  { id: 'sprinkles', line: 'L13',
    shots: [{ on: 'bean', dist: 0.95, yaw: -18, pitch: 4 }, cakeCU, twoShot],
    sfx: [{ at: 'w:more', name: 'shimmer', gain: 0.6 }, { at: 1.08, name: 'shimmer', gain: 0.8 }, { at: 1.66, name: 'sparkle', gain: 0.7 }],
    act(s, c) {
      const sh = sin(c.t * (c.t > 1.0 ? 30 : 18)) * (c.t > 1.0 ? 24 : 12), jar = s.jar; s.obj('SprinkleJar').visible = false;
      const b = beanChair(s, { lean: 18 }).pose({ armR: [110 + sh, 10, 0], armL: [60, -10, 0], head: [-16, 0, 0] }).expr({ eyes: c.t > 1.0 ? 'squint' : 'happy', brows: c.t > 1.0 ? 'angry' : 'raised', mouth: c.t > 1.0 ? 'scream' : 'grin' });
      b.hold('jar', jar, true, 'R'); jar.position.set(0, -0.3, 0.02); jar.rotation.set(PI, 0, 0); jar.scale.setScalar(1);
      dotChair(s).pose({ armL: [50, -16, 0], armR: [50, -16, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', frosting: true });
      poseSprinkles(s, c.t, true);
    } },
  // 20 ─ "It's PERFECT!"  (candles lit)
  { id: 'perfect', line: 'L14', pad: [0.1, 0.4],
    shots: [cakeCU, { ...twoShot, focus: 'dottie' }],
    sfx: [{ at: 0.05, name: 'sparkle', gain: 0.8 }, { at: 0.05, name: 'kaching', gain: 0.5 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0.05, 0.35));
      dotChair(s, { lean: 0 }).pose({ armL: [lerp(50, 165, k), 20, 0], armR: [lerp(50, 165, k), 20, 0], head: [10 * k, 0, 0], lift: 0.04 * Math.abs(sin(c.t * 9)) * seg(c.t, 0.05, 0.3) })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6, frosting: true });
      beanChair(s, { lean: 0 }).pose({ armL: [lerp(50, 160, k), 30, 0], armR: [lerp(50, 160, k), 30, 0], head: [10 * k, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
    } },
  // 21 ─ click. Ceiling light on, door open. Two heads turn.
  { id: 'lights', dur: 1.3, inFrame: [], music: 'stop',
    shots: [{ ...twoShot, dolly: [0, 0, 0.1], focus: 'dottie' }],
    sfx: [{ at: 0.3, name: 'click' }, { at: 0.32, name: 'scratch' }],
    act(s, c) {
      const on = c.t >= 0.3, turn = easeOut(seg(c.t, 0.45, 0.8)); s.setLights(on ? 1 : 0); s.setDoor(on ? 1 : 0);
      dotChair(s, { lean: 0, head: [0, TO_DOOR_D * turn, 0] }).pose({ armL: [165, 20, 0], armR: [165, 20, 0], auto: { blink: !on, idle: on ? 0 : 1 } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', frosting: true, look: [-0.8, 0] } : { eyes: 'happy', brows: 'raised', mouth: 'grin', frosting: true });
      beanChair(s, { lean: 0, head: [0, TO_DOOR_B * turn, 0] }).pose({ armL: [160, 30, 0], armR: [160, 30, 0], auto: { blink: !on, idle: on ? 0 : 1 } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', look: [-0.8, 0] } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      if (on) momAtDoor(s).pose({ armR: [60, -40, 0], armL: [60, -40, 0], head: [-4, 0, 6] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
    } },
  // 22 ─ Mom in the doorway, arms crossed: "Baking… at 3 AM?"
  { id: 'mom', line: 'L15',
    shots: [{ pos: [-0.45, 1.2, 0.1], look: [-1.8, 1.2, 1.05], fov: 40, dolly: [0.05, 0, 0.08], focus: 'mom' }, { on: 'mom', dist: 1.15, yaw: -22, pitch: -4 }],
    sfx: [{ at: 'w:3', name: 'boom', gain: 0.6 }],
    act(s, c) {
      const a = c.w('at'), k = seg(c.t, a - 0.1, a + 0.15), tap = sin(c.t * 12) * 6 * seg(c.t, 0.2, 0.4);
      momAtDoor(s).pose({ armR: [60, -40, 0], armL: [60 + tap, -40, 0], torso: [6 * k, 0, 0], head: [-6 - 4 * k, 0, 8] })
        .expr({ eyes: 'half', brows: k > 0.5 ? 'raised' : 'skeptic', mouth: k > 0.5 ? 'smirk' : 'flat' });
      dotChair(s, { lean: 0, head: [0, TO_DOOR_D, 0] }).pose({ armL: [165, 20, 0], armR: [165, 20, 0], torso: [0, 0, tremble(c, 0.4)], auto: { blink: false, idle: 0 } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.8, 0], sweat: true, frosting: true });
      beanChair(s, { lean: 0, head: [0, TO_DOOR_B, 0] }).pose({ armL: [160, 30, 0], armR: [160, 30, 0], torso: [0, 0, tremble(c, 0.4)], auto: { blink: false, idle: 0 } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.8, 0], sweat: true });
    } },
  // 23 ─ AAAH! RUN!  they jump off the chairs and bolt
  { id: 'scream', line: 'L16', also: [{ line: 'L17', at: 0.12 }], inFrame: [], music: 'panic',
    shots: [{ ...twoShot, shake: 1, focus: 'bean', dolly: [0, 0, 0] }, { pos: [0.5, 1.2, 1.75], look: 'bean', track: true, fov: 50, focus: 'bean', dolly: [0, 0, 0] }],
    sfx: [{ at: 0.95, name: 'boing', gain: 0.7 }, { at: 1.1, name: 'whoosh' }, { at: 1.35, name: 'whoosh', gain: 0.8 }],
    act(s, c) {
      const run = seg(c.t, 0.95, c.dur), step = c.t * 10 * PI, flail = sin(c.t * 30) * 25, jump = seg(c.t, 0.95, 1.3);
      const bp = along([CHAIR_R, [0.55, -0.6], [1.15, 0.6], [1.0, 2.1]], easeInOut(run));
      s.bean.at(bp.p[0], bp.p[1], run > 0 ? bp.h : -8, lerp(SEAT, 0, sat(jump) ** 2) + sin(jump * PI) * 0.22)
        .pose({ legL: run > 0.02 ? sin(step) * 48 : 0, legR: run > 0.02 ? -sin(step) * 48 : 0, armL: [168 + flail, 14, 0], armR: [168 - flail, 14, 0], torso: [run * 14, 0, 0], lift: run > 0.1 ? Math.abs(sin(step)) * 0.05 : sin(sat(c.t / 0.4) * PI) * 0.12, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      const drun = seg(c.t, 0.85, c.dur), dj = seg(c.t, 0.85, 1.2), dp = along([CHAIR_L, [-0.45, -1.3], [0.75, -1.15], [1.1, 0.4], [0.6, 2.1]], easeInOut(drun));
      s.dottie.at(dp.p[0], dp.p[1], drun > 0 ? dp.h : 8, lerp(SEAT, 0, sat(dj) ** 2) + sin(dj * PI) * 0.22)
        .pose({ armL: [168 - flail, 14, 0], armR: [168 + flail, 14, 0], legL: drun > 0.05 ? sin(step) * 48 : 0, legR: drun > 0.05 ? -sin(step) * 48 : 0, lift: drun > 0.05 ? Math.abs(sin(step)) * 0.05 : sin(sat(c.t / 0.4) * PI) * 0.16, head: [10, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, frosting: true });
    } },
  // 24 ─ button: Mom sits down with a fork. "Mmm… the REAL fridge monster… thanks you."
  { id: 'outro', line: 'L18', focus: 'mom', inFrame: ['mom'], music: 'button', pad: [0.25, 0.5],
    shots: [{ on: 'mom', dist: 1.3, yaw: 14, pitch: 2, up: -0.15 }, { pos: [0.35, 1.25, 0.65], look: [-0.55, 1.08, -0.7], fov: 44, focus: 'mom' }],
    sfx: [{ at: 0.08, name: 'thud', gain: 0.6 }, { at: 'w:real', name: 'chomp', gain: 0.6 }, { at: -0.4, name: 'jingle', gain: 0.4 }],
    act(s, c) {
      const sit = easeOut(seg(c.t, 0, 0.25)), r = c.w('real'), bite = sin(seg(c.t, r - 0.4, r + 0.1) * PI), th = c.w('thanks'), wink = c.t > th && c.t < th + 0.6;
      s.bean.hide(); s.dottie.hide();
      s.mom.group.visible = true;
      s.mom.at(CHAIR_L[0], CHAIR_L[1], 6, lerp(0.2, SEAT + 0.02 - 0.30 * 1.65, sit)).sit();
      forkIn(s.mom, s.fork.mom, 60).pose({ armR: [lerp(60, 120, bite), -18, 0], armL: [44, -12, 0], torso: [8, 0, 0], head: [2 + 6 * bite, 0, 6], auto: { talk: 0.6 } })
        .expr(wink ? { eyes: 'happy', brows: 'raised', mouth: 'grin', frosting: true } : { eyes: 'half', brows: 'raised', mouth: 'smirk', frosting: c.t > r });
      s.fork.mom.scale.setScalar(0.62);
    } },
];
