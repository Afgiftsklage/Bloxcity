// dec08 — "When your sister gives the CAT a haircut"  (non-holiday sister Short; toy family, the cozy room at night, ~44 s)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Dottie shaves Muffin the fat orange cat with Dad's beard trimmer (seen in second 1): he comes out a skinny pink poodle.
// She shoves the trimmer into Bean's hands as Mom walks in and blames him. Mom punishes Bean, then asks Bean one question:
// "did you use my KITCHEN scissors?" Know-it-all Dottie corrects him: "it was DAD'S beard trimmer, obviously... oops."
// Button: Mom comforts the cat; behind her, Dottie sneaks back for the trimmer and eyes the cat's last pom-pom -> loop to frame 1.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};
export const props = [{ name: 'cat', file: 'lib/char_cat.glb' }];

// ---- blocking marks
const CAT = [0.0, -1.12], CATF = 40, CATS = 1.25;            // Muffin, 3/4 toward the camera
const DS = [-0.12, -1.5];                                     // Dottie behind the cat (shaving)
const DL = [-0.45, -0.82], BR = [0.42, -0.8];                 // Dottie left, Bean right
const DH = [0.12, -0.92];                                     // Dottie next to Bean (hands him the trimmer)
const MDOOR = [-1.05, -0.05];                                 // Mom just inside, lights on
const MP = [0.95, -0.38];                                     // Mom on Bean's side (keeps her out of the kids' shots)
const FLOOR_TRIM = [0.3, -0.62];                              // where Bean drops the trimmer
const DEXIT = [-1.35, -0.25];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;
const FMD = faceTo(MDOOR, [0, -0.9]), FMP = faceTo(MP, BR), FMPD = faceTo(MP, DL);
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const CATHEAD = [CAT[0] + 0.24 * CATS, 0.36 * CATS, CAT[1]];  // world point of Muffin's head (facing +x)

// ---- shared camera setups
const twoCam = { pos: [0.08, 0.95, 0.6], look: [0.08, 0.62, -1.1], fov: 54, focus: [0, 0.6, -1.1] };
const catCam = { pos: [0.28, 0.66, -0.2], look: [0.08, 0.36, -1.08], fov: 50, focus: [0.1, 0.38, -1.0] };
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.15, yaw: -30, pitch: 4, fov: 46 };
const threeCam = { pos: [0.95, 1.3, 1.45], look: [-0.35, 0.8, -0.65], fov: 60, focus: 'dottie' };
const backCam = { pos: [-0.95, 0.95, 0.45], look: [-0.15, 0.72, -0.85], fov: 64, focus: 'dottie' };      // Dottie in front, Mom busy with Bean behind
const dotCU = { ...dotCam, dist: 0.74, yaw: -12, pitch: 2 };

// ---- props built in code (setup runs once)
const FUR = '#e2701d', PINK = '#f3a39b';
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function trimmer(s) {
  const g = s.prim('group', []); s.scene.remove(g);
  s.prim('box', [0.034, 0.12, 0.026], { color: '#2a2c33', rough: 0.4, metal: 0.2, parent: g, pos: [0, 0, 0] });
  s.prim('box', [0.036, 0.05, 0.028], { color: '#4a4f5c', rough: 0.7, parent: g, pos: [0, -0.02, 0] });                     // grip
  s.prim('box', [0.046, 0.02, 0.03], { color: '#c9ced6', rough: 0.25, metal: 0.85, parent: g, pos: [0, 0.07, 0] });          // blade head
  for (let k = 0; k < 6; k++) s.prim('box', [0.004, 0.008, 0.03], { color: '#e8ecf0', rough: 0.2, metal: 0.9, parent: g, pos: [-0.019 + k * 0.0076, 0.083, 0] });
  s.prim('sphere', [0.004], { color: '#5dff8a', emissive: '#5dff8a', ei: 2.5, parent: g, pos: [0, 0.03, 0.014], cast: false });
  return g;
}
export function setup(s) {
  // ---- Muffin (library cat) + the poodle cut
  const cat = s.cat = s.lib.cat; const n = k => cat.getObjectByName(k);
  s.catN = { body: n('CatBody'), torso: n('CatTorso'), head: n('CatHead'), tail: n('CatTail'), legs: ['CatLegFL', 'CatLegFR', 'CatLegBL', 'CatLegBR'].map(n),
    legMesh: ['CatLegMeshFL', 'CatLegMeshFR', 'CatLegMeshBL', 'CatLegMeshBR'].map(n), segs: [0, 1, 2, 3, 4, 5].map(i => n('CatTailSeg' + i)),
    stripes: [0, 1, 2].map(i => n('CatStripe' + i)), eyeW: [n('CatEyeWhiteL'), n('CatEyeWhiteR')], pupils: [n('CatPupilL'), n('CatPupilR')] };
  const furMat = s.catN.torso.material, pink = furMat.clone(); pink.color.set(PINK); pink.roughness = 0.55;
  s.catMat = { fur: furMat, pink };
  const fur = (r, parent, pos, sc = [1, 1, 1]) => { const m = s.prim('sphere', [r], { color: FUR, rough: 0.95, parent, pos }); m.scale.set(...sc); s.rest.get(m)?.s.copy(m.scale); return m; };
  s.poms = [];
  s.poms.push(fur(0.075, s.catN.head, [0, 0.085, -0.015], [1, 0.85, 1]));                     // top-knot
  for (let k = 0; k < 5; k++) s.poms.push(fur(0.03, s.catN.head, [0.055 * cos(k * 1.3), 0.11 + 0.02 * sin(k * 2.1), -0.02 + 0.04 * sin(k * 1.3)]));
  s.poms.push(fur(0.06, s.catN.tail, [0, 0.24, -0.21]));                                      // tail pom-pom
  for (const leg of s.catN.legs) s.poms.push(fur(0.042, leg, [0, -0.125, 0.005], [1, 0.8, 1])); // ankle cuffs
  s.poms.push(fur(0.07, s.catN.body, [0, 0.03, 0.15], [1.25, 0.9, 0.7]));                     // chest ruff
  // ---- fur clumps (fly off during the shave, then lie on the rug as a pile)
  s.clumps = [];
  for (let i = 0; i < 46; i++) { const m = s.prim('sphere', [0.022 + 0.018 * rnd(i)], { color: i % 5 ? FUR : '#c45a14', rough: 1, cast: false }); m.scale.set(1, 0.6, 1.2); s.rest.get(m)?.s.copy(m.scale);
    s.clumps.push({ m, a: rnd(i + 3) * 2 * PI, v: 0.5 + 0.9 * rnd(i + 5), up: 0.4 + 0.9 * rnd(i + 9), d: rnd(i + 13) * 0.5, px: (rnd(i + 17) - 0.5) * 0.5, pz: (rnd(i + 19) - 0.5) * 0.35 }); }
  // ---- Dad's beard trimmer: one per holder (a prop stays parented to the first arm that holds it) + one on the floor
  s.trimD = trimmer(s); s.trimB = trimmer(s); s.trimF = trimmer(s); s.scene.add(s.trimF);
  s.trimLight = s.addLight('point', { color: '#ffe0b0', distance: 1.2, pos: [0, 0.6, -1.1] });
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'poodle', 'freak', 'hold', 'mom', 'blame', 'gave', 'sob', 'week', 'bye', 'scissors', 'what', 'trimmer', 'oops', 'busted', 'room'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
function catPose(s, c, { shaved = true, look = 0, glare = false, shiver = 0, tailWag = 1, at = CAT, f = CATF, hiss = 0 } = {}) {
  const N = s.catN, cat = s.cat; cat.visible = true;
  cat.position.set(at[0], 0, at[1]); cat.rotation.set(0, rad(f), 0); cat.scale.setScalar(CATS);
  const br = sin(c.T * 3.2) * 0.012, sh = shiver ? sin(c.T * 60) * 0.006 * shiver : 0;
  N.body.position.set(sh, 0.2 + br * 0.3, 0); N.body.rotation.set(0, 0, 0);
  N.head.rotation.set(rad(-6 + (hiss ? -10 : 0)), rad(look), rad(4 * sin(c.T * 1.3)));
  N.tail.rotation.set(rad(-10 + (hiss ? -30 : 0)), rad(18 * sin(c.T * 2.4) * tailWag), 0);
  for (const l of N.legs) l.rotation.set(0, 0, 0);
  N.torso.material = shaved ? s.catMat.pink : s.catMat.fur;
  N.torso.scale.set(shaved ? 0.6 : 1, shaved ? 0.66 : 1 + br, shaved ? 0.92 : 1);
  for (const m of N.legMesh) { m.material = shaved ? s.catMat.pink : s.catMat.fur; m.scale.set(shaved ? 0.55 : 1, 1, shaved ? 0.55 : 1); }
  N.segs.forEach((m, i) => { if (i < 5) { m.material = shaved ? s.catMat.pink : s.catMat.fur; m.scale.setScalar(shaved ? 0.6 : 1); } else m.visible = !shaved; });
  for (const m of N.stripes) m.visible = !shaved;
  for (const p of s.poms) p.visible = shaved;
  for (const w of N.eyeW) w.scale.set(1, glare ? 0.45 : 1, 1);
  for (const p of N.pupils) p.scale.set(glare ? 0.7 : 1, glare ? 0.45 : 1, 1);
}
function clumps(s, tau, pile = true) {         // tau = seconds since the shave started (<0: none)
  for (const [i, p] of s.clumps.entries()) {
    const t = tau - p.d * 0.6; if (t < 0) { p.m.visible = false; continue; }
    const fall = 1.1 + p.v * 0.4, u = sat(t / fall);
    if (u >= 1 && !pile) { p.m.visible = false; continue; }
    p.m.visible = true;
    const x0 = CAT[0] + p.px * 0.5, z0 = CAT[1] + p.pz * 0.5, y0 = 0.32 * CATS;
    const r = 0.1 + 0.32 * p.v * easeOut(u);
    const y = u < 1 ? y0 + p.up * 0.55 * sin(PI * Math.min(1, u * 1.15)) * (1 - u) + (0.012 - y0) * easeIn(u) : 0.012;
    p.m.position.set(x0 + cos(p.a) * r, Math.max(0.012, y), z0 + sin(p.a) * r * 0.8);
    p.m.rotation.set(u < 1 ? t * 7 * p.v : 0, t * 3, u < 1 ? t * 5 : 0);
  }
}
export function base(s, c) {
  const i = I[c.id];
  for (const nm of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(nm); if (o) o.visible = false; }
  s.setClock('7:42');
  const lit = i >= I.mom; s.setLights(lit ? 1 : 0); s.setDoor(c.id === 'mom' ? 1 : 0);
  s.trimD.visible = s.trimB.visible = false; s.trimF.visible = false; s.trimLight.intensity = 0;
  s.mom.group.visible = i >= I.mom;
  catPose(s, c, { shaved: i > I.hook });
  clumps(s, i > I.hook ? 9 : -1);
  if (i >= I.busted && c.id !== 'busted') floorTrim(s);
}
function floorTrim(s, p = FLOOR_TRIM) { s.trimF.visible = true; s.trimF.position.set(p[0], 0.016, p[1]); s.trimF.rotation.set(PI / 2, 0, 0.6); }
// held trimmer: on = buzzing (vibrates)
function holdTrim(ch, s, which, c, on = false, k = 1) {
  const g = which === 'D' ? s.trimD : s.trimB; ch.hold('trim', g, true, 'R');
  const v = on ? sin(c.T * 140) * 0.004 : 0;
  g.position.set(v, which === 'D' ? -0.33 : -0.46, 0.04 + v); g.rotation.set(PI + rad(20), 0, 0); g.scale.setScalar(k * 1.6);
  return ch;
}
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };

export const beats = [
  // 1 ─ HOOK: Dottie (behind the fluffy cat) raises the buzzing trimmer. Bean: "Dottie, NO! Not the CAT!" -> she dives in: fur explodes
  { id: 'hook', line: 'L01', music: 'stop', pad: [0.07, 0.75], cutAt: ['w:no-0.05', 'w:cat+0.05'],
    shots: [twoCam, { ...dotCam, dist: 1.0, yaw: -8, pitch: 6, up: -0.05 }, { ...catCam, shake: 0.5 }],
    sfx: [{ at: 0.0, name: 'buzz', dur: 1.6, gain: 0.55 }, { at: 'w:cat', name: 'buzz', dur: 1.2, gain: 0.8 }, { at: 'w:cat+0.1', name: 'meow', gain: 0.8 }, { at: 'w:cat+0.1', name: 'whoosh', gain: 0.9 }, { at: -0.35, name: 'pop', gain: 0.5 }],
    act(s, c) {
      const ct = c.w('cat'), dive = smooth(seg(c.t, ct - 0.1, ct + 0.15)), shaved = c.t > ct + 0.45;
      catPose(s, c, { shaved, look: shaved ? -60 : 0, glare: shaved, hiss: dive > 0.5 && !shaved ? 1 : 0, shiver: shaved ? 1 : 0 });
      clumps(s, c.t - ct - 0.05);
      const raise = smooth(seg(c.t, 0, 0.5));
      const d = s.dottie.at(DS[0], DS[1], 4).pose({ armL: [lerp(30, 60, dive), 20, 0], armR: [lerp(120, 165, raise) - 100 * dive, 10, 0], torso: [8 + 26 * dive, 0, 0], head: [lerp(-4, 14, dive), 0, 0] })
        .expr(dive > 0.3 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'half', brows: 'angry', mouth: 'grin', look: [0.2, -0.4] });
      holdTrim(d, s, 'D', c, true, 1 / 1.12);
      const reach = smooth(seg(c.t, 0.05, 0.4));
      s.bean.at(BR[0], BR[1], FB - 20).pose({ armL: [lerp(-8, 95, reach), lerp(30, 0, reach), 0], armR: [lerp(-8, 70, reach), 20, 0], torso: [8 * reach, 0, 0], head: [6, yawTo(BR, FB - 20, DS) * 0.7, 0] })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [-0.5, 0] });
    } },
  // 2 ─ the fur settles: Muffin is a skinny pink poodle (top-knot, pom-pom tail). Dottie giggles: "Look! He's a POODLE now!"
  { id: 'poodle', line: 'L02', music: 'sneak', pad: [0.05, 0.2], cutAt: ['w:look-0.05'],
    shots: [{ ...catCam, dolly: [0, 0, -0.06] }, { pos: [0.3, 1.0, 0.25], look: [-0.08, 0.55, -1.3], fov: 50, focus: 'dottie' }],
    sfx: [{ at: 0.05, name: 'sparkle', gain: 0.5 }, { at: 'w:poodle', name: 'boing', gain: 0.5 }, { at: 0.6, name: 'meow', gain: 0.4 }],
    act(s, c) {
      catPose(s, c, { look: -50 + 20 * sin(c.t * 2), glare: true, shiver: 1, tailWag: 0.4 });
      const pt = backOut(seg(c.t, c.w('look') - 0.15, c.w('look') + 0.05)), gig = c.t < c.w('look') ? sin(c.t * 22) * 4 : 0;
      const d = s.dottie.at(DS[0], DS[1], 8).pose({ armL: [lerp(20, 80, pt), lerp(20, 40, pt), 0], armR: [60, 10, 0], torso: [4 + gig * 0.5, 0, 0], head: [8 + gig, 0, 6 * sin(c.t * 3)] })
        .expr(c.t < c.w('look') ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'happy', brows: 'raised', mouth: 'smile', look: [0.3, -0.3] });
      holdTrim(d, s, 'D', c, false, 1 / 1.12);
      s.bean.at(BR[0], BR[1], FB - 20).pose({ armL: [150, 30, 0], armR: [150, 30, 0], head: [8, yawTo(BR, FB - 20, CAT) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.6, -0.3] });
    } },
  // 3 ─ Bean, hands on his head: "Mom is gonna FREAK out!"  -> footsteps outside; Dottie hears them
  { id: 'freak', line: 'L03', pad: [0.05, 0.45], cutAt: ['w:freak-0.05'],
    shots: [beanCam, { ...dotCam, dist: 0.8, yaw: -6, pitch: 4 }],
    sfx: [{ at: 'w:freak', name: 'sting', gain: 0.35 }, { at: -0.6, name: 'step', gain: 0.6 }, { at: -0.32, name: 'step', gain: 0.7 }, { at: -0.05, name: 'step', gain: 0.8 }],
    act(s, c) {
      catPose(s, c, { look: -30, glare: true, shiver: 1, tailWag: 0.4 });
      const hop = c.t > c.w('freak') && c.t < c.w('freak') + 0.4 ? Math.abs(sin((c.t - c.w('freak')) * 12)) * 0.03 : 0;
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [160, 25, 0], armR: [160, 25, 0], head: [6, yawTo(BR, FB, DS) * 0.5, 8 * sin(c.t * 9)], lift: hop }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [-0.4, 0] });
      const hear = c.t > c.dur - 0.7;
      const d = s.dottie.at(DS[0], DS[1], hear ? -20 : 6).pose({ armL: [-8, 20, 0], armR: [50, 10, 0], head: [hear ? 4 : 8, hear ? -40 : 0, 0] })
        .expr(hear ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [-0.7, 0], sweat: true } : { eyes: 'half', brows: 'raised', mouth: 'smirk' });
      holdTrim(d, s, 'D', c, false, 1 / 1.12);
    } },
  // 4 ─ Dottie zips over and shoves the trimmer into Bean's hands: "Here. Hold this."
  { id: 'hold', line: 'L04', pad: [0.05, 0.35], cutAt: ['w:hold-0.05'],
    shots: [{ pos: [0.3, 0.98, 0.75], look: [0.25, 0.6, -0.95], fov: 52, focus: 'bean' }, { on: 'bean', dist: 0.75, yaw: 28, pitch: 10, fov: 46, up: -0.14 }],
    sfx: [{ at: 0.0, name: 'whoosh', gain: 0.8 }, { at: 'w:hold', name: 'pop', gain: 0.6 }, { at: -0.3, name: 'buzz', dur: 0.3, gain: 0.5 }],
    act(s, c) {
      catPose(s, c, { look: 0, glare: true, shiver: 1, tailWag: 0.4 });
      const h = c.w('hold'), give = c.t > h + 0.12, zip = easeOut(seg(c.t, 0, 0.25));
      const P = mix2(DS, DH, zip);
      const d = s.dottie.at(P[0], P[1], faceTo(DH, BR) - 10).pose({ armL: [-8, 20, 0], armR: [lerp(40, 80, smooth(seg(c.t, h - 0.25, h))), 0, 0], head: [6, 0, 0], ...(zip < 1 ? walk(c, 1, 16) : {}) })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.3 });
      if (!give) holdTrim(d, s, 'D', c, false, 1 / 1.12);
      const b = s.bean.at(BR[0], BR[1], FB - 30).pose({ armL: [give ? 40 : -8, 20, 0], armR: [give ? 62 : 20, 4, 0], head: [10, yawTo(BR, FB - 30, DH) * 0.6, 0] })
        .expr(give ? { eyes: 'shock', brows: 'worried', mouth: 'o', look: [0, -0.6] } : { eyes: 'open', brows: 'raised', mouth: 'flat', look: [-0.5, 0] });
      if (give) holdTrim(b, s, 'B', c, c.t > c.dur - 0.32);
    } },
  // 5 ─ click: the light snaps on. Mom in the doorway: "WHAT happened to Muffin?!"
  { id: 'mom', line: 'L05', music: 'stop', pad: [0.25, 0.25], cutAt: ['w:muffin-0.05'],
    shots: [{ on: 'mom', dist: 1.15, yaw: -8, pitch: 2, fov: 46 }, { pos: [-0.3, 0.66, -0.25], look: [0.05, 0.36, -1.08], fov: 50, focus: [0.05, 0.38, -1.05], shake: 0.3 }],
    sfx: [{ at: 0.02, name: 'click', gain: 0.8 }, { at: 0.05, name: 'creak', gain: 0.4 }, { at: 'w:muffin', name: 'sting', gain: 0.55 }, { at: 'w:muffin+0.15', name: 'meow', gain: 0.5 }],
    act(s, c) {
      catPose(s, c, { look: -70, glare: true, shiver: 1, tailWag: 0.3 });
      const pt = backOut(seg(c.t, 0.15, 0.45));
      momAt(s, MDOOR, FMD).pose({ armL: [lerp(-8, 140, pt), lerp(30, -10, pt), 0], armR: [lerp(-8, 140, pt), lerp(30, -10, pt), 0], head: [-4, 0, 0], torso: [-6 * pt, 0, 0] })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'scream', look: [0.3, 0.3] });
      s.dottie.at(DL[0], DL[1], FD).pose({ ...HIPS, head: [6, yawTo(DL, FD, MDOOR) * 0.6, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 20, 0], armR: [62, 4, 0], head: [6, yawTo(BR, FB, MDOOR) * 0.6, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' }), s, 'B', c, true);
    } },
  // 6 ─ Dottie points: "Bean did it! He's still HOLDING it!"  -> Bean, trimmer still buzzing in his hands
  { id: 'blame', line: 'L06', music: 'spooky', pad: [0.05, 0.2], cutAt: ['w:holding-0.05'],
    shots: [{ ...dotCam, dist: 0.8, yaw: -16 }, { on: 'bean', dist: 0.95, yaw: -25, pitch: 0, fov: 48, up: -0.25 }],
    sfx: [{ at: 'w:bean', name: 'pop', gain: 0.6 }, { at: 'w:holding', name: 'buzz', dur: 0.8, gain: 0.6 }],
    act(s, c) {
      catPose(s, c, { look: -40, glare: true, shiver: 0.6, tailWag: 0.3 });
      const pt = backOut(seg(c.t, c.w('bean') - 0.15, c.w('bean') + 0.05));
      s.dottie.at(DL[0], DL[1], FD + 10 * pt).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 88, pt), lerp(30, 0, pt), 0], head: [8, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'grin', look: [0.5, 0] });
      momAt(s, MDOOR, FMD).pose({ ...HIPS, head: [-10, yawTo(MDOOR, FMD, BR) * 0.7, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 20, 0], armR: [62, 4, 0], head: [8, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, -0.5] }), s, 'B', c, c.t > c.w('holding'));
    } },
  // 7 ─ Bean, waving the trimmer at Dottie: "She just GAVE it to me!"
  { id: 'gave', line: 'L07', pad: [0.05, 0.15],
    shots: [beanCam],
    sfx: [{ at: 'w:gave', name: 'boing', gain: 0.4 }],
    act(s, c) {
      catPose(s, c, { look: -40, glare: true, shiver: 0.6 });
      const wave = sin(c.t * 11) * 14;
      holdTrim(s.bean.at(BR[0], BR[1], FB - 15).pose({ armL: [100, 10, 0], armR: [70 + wave, 4, 0], head: [8, yawTo(BR, FB - 15, MDOOR) * 0.6, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.6, 0] }), s, 'B', c);
      s.dottie.at(DL[0], DL[1], FD).pose(HIPS).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      momAt(s, MDOOR, FMD).pose(HIPS).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown' });
    } },
  // 8 ─ fake tears: "I tried to STOP him, Mommy!"  (she peeks through her fingers on "Mommy")
  { id: 'sob', line: 'L08', pad: [0.05, 0.25], cutAt: ['w:stop-0.05'],
    shots: [dotCU, { ...dotCU, dist: 0.66, yaw: -6 }],
    sfx: [{ at: 'w:mommy', name: 'squeak', gain: 0.4 }, { at: 'w:mommy+0.4', name: 'tick', gain: 0.5 }],
    act(s, c) {
      const peek = c.t > c.w('mommy') + 0.25, sob = sin(c.T * 18) * 3;
      s.dottie.at(DL[0], DL[1], FD - 15).pose({ armL: [150, 8, 0], armR: [peek ? 120 : 150, peek ? 30 : 8, 0], head: [-6 + sob, peek ? -12 : 0, 0], torso: [6 + sob * 0.5, 0, 0], auto: { blink: false } })
        .expr(peek ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.8, 0] } : { eyes: 'closed', brows: 'sad', mouth: 'scream', blush: 0.5 });
      momAt(s, MDOOR, FMD).pose(HIPS).expr({ eyes: 'sad', brows: 'worried', mouth: 'frown' });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 20, 0], armR: [62, 4, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'o' }), s, 'B', c);
      catPose(s, c, { look: -40, glare: true });
    } },
  // 9 ─ Mom steps in between the kids, points at Bean: "Bean. No video games for a WEEK."
  { id: 'week', line: 'L09', music: 'stop', pad: [0.05, 0.25], cutAt: ['w:no-0.05'],
    shots: [{ pos: [-0.2, 1.5, 1.6], look: [0.3, 1.0, -0.5], fov: 62, focus: 'mom' }, { ...momCam, yaw: -20, dist: 1.1 }],
    sfx: [{ at: 0.05, name: 'step', gain: 0.5 }, { at: 0.35, name: 'step', gain: 0.5 }, { at: 'w:week', name: 'wah', gain: 0.5 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      const go = smooth(seg(c.t, 0, 0.55)), P = mix2(MDOOR, MP, go), pt = backOut(seg(c.t, c.w('no') - 0.2, c.w('no')));
      momAt(s, P, go < 1 ? faceTo(MDOOR, MP) : FMP).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, pt), lerp(30, 0, pt), 0], head: [-10, 0, 0], ...(go > 0 && go < 1 ? walk(c, 0.8, 9) : {}) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.2, 0.5] });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 20, 0], armR: [62, 4, 0], head: [14, 0, 0] }).expr(c.t > c.w('week') ? { eyes: 'sad', brows: 'sad', mouth: 'frown' } : { eyes: 'shock', brows: 'worried', mouth: 'o' }), s, 'B', c);
      s.dottie.at(DL[0], DL[1], FD + 20).pose(HIPS).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 10 ─ behind Mom's back, Dottie waves bye-bye, whispering: "Bye bye, video games"
  { id: 'bye', line: 'L10', music: 'comedy', pad: [0.05, 0.2],
    shots: [backCam, dotCU],
    cutAt: ['w:video-0.05'],
    sfx: [{ at: 'w:bye', name: 'sparkle', gain: 0.4 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      momAt(s, MP, FMP).pose({ armL: [-8, 30, 0], armR: [70, 0, 0], head: [-10, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      const wave = sin(c.t * 12) * 25;
      s.dottie.at(DL[0], DL[1], FD + 10).pose({ armL: [-8, 30, 0], armR: [130, 10 + wave, 0], head: [8, 10, 10] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.6, -0.2] });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 20, 0], armR: [62, 4, 0], head: [14, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' }), s, 'B', c);
    } },
  // 11 ─ Mom picks a cat hair off the trimmer, thinks: "Hmm. Bean... did you use my KITCHEN scissors?"
  { id: 'scissors', line: 'L11', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:bean-0.05', 'w:kitchen-0.05'],
    shots: [{ ...momCam, yaw: -24, dist: 1.0, pitch: 2 }, { pos: [-0.7, 1.25, 1.45], look: [0.6, 0.75, -0.6], fov: 58, focus: 'mom' }, { ...momCam, yaw: -16, dist: 0.9, pitch: 0 }],
    sfx: [{ at: 'w:hmm', name: 'tick', gain: 0.5 }, { at: 'w:scissors', name: 'sting', gain: 0.35 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      const bend = smooth(seg(c.t, c.w('bean') - 0.2, c.w('bean') + 0.3));
      momAt(s, MP, FMP).pose({ armL: [lerp(-8, 50, bend), 10, 0], armR: [c.t < c.w('bean') ? 90 : lerp(-8, 50, bend), c.t < c.w('bean') ? -20 : 10, 0], head: [lerp(-8, 10, bend), 0, c.t < c.w('bean') ? 8 : 0], torso: [28 * bend, 0, 0] })
        .expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.3, 0.5] });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 20, 0], armR: [62, 4, 0], head: [16, yawTo(BR, FB, MP) * 0.5, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'flat', look: [-0.3, 0.4] }), s, 'B', c);
      s.dottie.at(DL[0], DL[1], FD + 20).pose(HIPS).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.5, 0] });
    } },
  // 12 ─ Bean, honestly confused: "What scissors?"
  { id: 'what', line: 'L12', music: 'spooky', pad: [0.05, 0.25],
    shots: [{ ...beanCam, dist: 0.8, yaw: -8 }],
    sfx: [{ at: 'w:scissors', name: 'blip', gain: 0.4 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 40, 0], armR: [62, 14, 0], head: [12, yawTo(BR, FB, MP) * 0.5, -12] }).expr({ eyes: 'open', brows: 'worried', mouth: 'o', look: [-0.3, 0.4] }), s, 'B', c);
      momAt(s, MP, FMP).pose({ armL: [50, 10, 0], armR: [50, 10, 0], head: [10, 0, 0], torso: [28, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
      s.dottie.at(DL[0], DL[1], FD + 20).pose(HIPS).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 13 ─ Dottie can't help herself (eye-roll, know-it-all): "Ugh. It was DAD'S beard trimmer, obviously."
  { id: 'trimmer', line: 'L13', pad: [0.05, 0.3], cutAt: ['w:dads-0.05'],
    shots: [{ ...dotCam, dist: 0.82, yaw: -14, pitch: 2 }, backCam],
    sfx: [{ at: 'w:ugh', name: 'slide', gain: 0.35 }, { at: 'w:obviously', name: 'ding', gain: 0.3 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      const roll = c.t < c.w('it') ? smooth(seg(c.t, c.w('ugh'), c.w('ugh') + 0.3)) : 0, hand = smooth(seg(c.t, c.w('dads') - 0.2, c.w('dads')));
      s.dottie.at(DL[0], DL[1], FD + 15).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 70, hand), lerp(30, 40, hand), 0], head: [8 + 10 * roll, 0, 8 * sin(c.t * 2.5)] })
        .expr(roll > 0.2 ? { eyes: 'half', brows: 'raised', mouth: 'flat', look: [0, 1] } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.5, 0] });
      momAt(s, MP, FMP).pose({ armL: [50, 10, 0], armR: [50, 10, 0], head: [10, 0, 0], torso: [28 * (1 - smooth(seg(c.t, c.w('trimmer'), c.dur))), 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 40, 0], armR: [62, 14, 0], head: [10, yawTo(BR, FB, DL) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'o', look: [-0.6, 0] }), s, 'B', c);
    } },
  // 14 ─ freeze. Mom slowly turns round. "...Oops."
  { id: 'oops', line: 'L14', music: 'stop', pad: [0.35, 0.3], cutAt: ['w:oops-0.05'],
    shots: [{ on: 'mom', dist: 1.05, yaw: 30, pitch: 0, fov: 44 }, { ...dotCU, dist: 0.68, yaw: -8, dolly: [0, 0, -0.05] }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.6 }, { at: 'w:oops', name: 'tick', gain: 0.6 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      const turn = smooth(seg(c.t, 0.0, 0.5));
      momAt(s, MP, lerp(FMP, FMPD, turn)).pose({ ...HIPS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      s.dottie.at(DL[0], DL[1], FD + 15).pose({ armL: [-8, 20, 0], armR: [20, 20, 0], head: [6, 0, 0], auto: { blink: false } }).expr(c.t > c.w('oops') ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.2, 0] } : { eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.2, 0] });
      holdTrim(s.bean.at(BR[0], BR[1], FB).pose({ armL: [40, 40, 0], armR: [62, 14, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'smile' }), s, 'B', c);
    } },
  // 15 ─ Bean drops the trimmer and points with both hands: "BUSTED!"
  { id: 'busted', line: 'L15', music: 'comedy', pad: [0.05, 0.25],
    shots: [{ ...beanCam, dist: 0.9, yaw: 18, pitch: 2, shake: 0.2 }],
    sfx: [{ at: 'w:busted', name: 'boing', gain: 0.6 }, { at: 0.3, name: 'thud', gain: 0.5 }],
    act(s, c) {
      catPose(s, c, { look: -20, glare: true });
      const pt = backOut(seg(c.t, 0.0, 0.18)), hop = Math.abs(sin(c.t * 10)) * 0.04 * (c.t < 0.7 ? 1 : 0), u = sat((c.t - 0.05) / 0.25);
      s.bean.at(BR[0], BR[1], FB - 20).pose({ armL: [lerp(40, 90, pt), lerp(20, 0, pt), 0], armR: [lerp(62, 90, pt), 0, 0], head: [8, yawTo(BR, FB - 20, DL) * 0.8, 0], lift: hop }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      if (u < 1) { s.trimF.visible = true; s.trimF.position.set(lerp(BR[0] - 0.05, FLOOR_TRIM[0], u), lerp(0.42, 0.016, easeIn(u)), lerp(BR[1] + 0.12, FLOOR_TRIM[1], u)); s.trimF.rotation.set(u * 6, 0, u * 3); } else floorTrim(s);
      momAt(s, MP, FMPD).pose(HIPS).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      s.dottie.at(DL[0], DL[1], FD).pose({ armL: [-8, 20, 0], armR: [20, 20, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
    } },
  // 16 ─ Mom: "Dottie. Room. NOW."  Dottie trudges off; Mom kneels to Muffin. Behind her back, Dottie sneaks back for the trimmer,
  //      flicks it on and eyes the cat's last pom-pom ... (Bean's horrified face -> loop to frame 1: "Dottie, NO!")
  { id: 'room', line: 'L16', music: 'finale', pad: [0.05, 2.5], cutAt: ['w:now+0.5', 'w:now+1.55'],
    shots: [{ on: 'mom', dist: 1.0, yaw: -24, pitch: 2, fov: 46 }, { pos: [-0.1, 1.1, 1.3], look: [0.05, 0.45, -0.75], fov: 58, focus: [0.15, 0.3, -0.7] }, { on: 'dottie', dist: 0.95, yaw: -40, pitch: 4, fov: 46 }],
    sfx: [{ at: 'w:room', name: 'tick', gain: 0.5 }, { at: 'w:now', name: 'sting', gain: 0.4 }, { at: 'w:now+0.2', name: 'wah', gain: 0.5 }, { at: 'w:now+0.9', name: 'squeak', gain: 0.3 }, { at: 'w:now+1.6', name: 'buzz', dur: 0.9, gain: 0.8 }],
    act(s, c) {
      const n = c.w('now'), pt = backOut(seg(c.t, n - 0.2, n)), kneel = smooth(seg(c.t, n + 0.35, n + 0.9));
      catPose(s, c, { look: kneel > 0.5 ? 60 : -20, glare: c.t < n + 1.6, shiver: c.t > n + 1.6 ? 1 : 0 });
      const FK = faceTo(MP, CAT);
      momAt(s, MP, lerp(FMPD, FK, kneel)).pose({ armL: [lerp(-8, 60, kneel), 10, 0], armR: [lerp(lerp(-8, 85, pt), 60, kneel), lerp(30, -30, pt * (1 - kneel)), 0], head: [lerp(-8, 14, kneel), 0, 0], torso: [36 * kneel, 0, 0] })
        .expr(kneel > 0.5 ? { eyes: 'sad', brows: 'worried', mouth: 'smile' } : { eyes: 'angry', brows: 'angry', mouth: 'frown' });
      // Dottie: off (n+0.15 .. n+0.75), back (n+0.8 .. n+1.35), grabs (n+1.45), buzz + grin (n+1.6)
      const off = easeIn(seg(c.t, n + 0.15, n + 0.75)), back = easeOut(seg(c.t, n + 0.8, n + 1.35)), grab = c.t > n + 1.45, on = c.t > n + 1.6;
      const DG = [FLOOR_TRIM[0] - 0.12, FLOOR_TRIM[1] - 0.05];
      const P = back > 0 ? mix2(DEXIT, DG, back) : mix2(DL, DEXIT, off), f = back > 0 ? (back < 1 ? faceTo(DEXIT, DG) : 30) : off > 0 ? faceTo(DL, DEXIT) : FD;
      const d = s.dottie.at(P[0], P[1], f).pose({ armL: [-8, 20, 0], armR: [grab ? (on ? 162 : 40) : -8, grab && on ? 25 : 10, 0], head: [off > 0 && back === 0 ? -18 : 6, 0, 0], torso: [back > 0 && !grab ? 12 : 0, 0, 0], ...((off > 0 && off < 1) || (back > 0 && back < 1) ? walk(c, 0.6, back > 0 ? 7 : 9) : {}) })
        .expr(on ? { eyes: 'happy', brows: 'angry', mouth: 'grin', look: [0.6, 0] } : back > 0 ? { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0.2] } : { eyes: 'sad', brows: 'sad', mouth: 'frown' });
      if (grab) { holdTrim(d, s, 'D', c, on, 1 / 1.12); s.trimF.visible = false; } else floorTrim(s);
      const seen = c.t > n + 1.5;
      s.bean.at(BR[0], BR[1], FB - 20).pose({ armL: seen ? [95, 0, 0] : [-8, 30, 0], armR: seen ? [70, 20, 0] : [-8, 30, 0], head: [6, yawTo(BR, FB - 20, P) * 0.8, 0] })
        .expr(seen ? { eyes: 'shock', brows: 'worried', mouth: 'scream' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
];
