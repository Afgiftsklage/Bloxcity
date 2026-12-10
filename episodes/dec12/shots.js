// dec12 — "When your sister's PHONE snitches on her"  (genre test, council 2026-12-10: older audience; Sister Stories #17; the cozy room at night, ~50 s)
// Pure data + pose functions (no three.js imports at module level) so the same file drives the renderer and tools/retime.mjs.
// Same format as the hits (Bean's point of view, Mom judges, blame + trap), but the sister is a NEW teen big sister, Jade, and the object is hers: her phone.
// Frame 1: Jade dances for her phone (propped on the bookshelf, recording; its screen shows her live with a red REC dot = the viewer's clue)
// and backs toward Mom's tall mirror. Bean, on the floor: "Jade! WATCH OUT! Mom's MIRROR!" CRASH. "Relax. YOU'RE getting blamed for this."
// Mom: "What was that NOISE?!" Jade blames Bean; Mom punishes Bean; Jade gloats. [REHOOK] Mom spots the phone on the shelf.
// Trap (Jade's pride): "Filming a DANCE? I'd LOVE to see it." "It's my BEST one EVER! Watch!" -> the phone plays back the crash AND her own line.
// ...Oops. BUSTED. Mom takes the phone. Ending A: Bean "Follow for more!". Loop: Jade pulls a SECOND phone from her hoodie, props it up, dances -> frame 1.
// First episode on the bendy rig (elbows + knees, Mads 2026-12-10: "animate them more, arms can now bend").
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean: { scale: 1.0,  skin: '#F7C59A', bend: true },
  jade: { model: 'lib/char_town_teen', scale: 1.06, skin: '#F2B890', bend: true },
  mom:  { scale: 1.65, skin: '#EDB48C', bend: true },
};

// ---- blocking marks
const PH = [2.1, 1.0, 0.74];                                  // the phone on the bookshelf (Shelf_2), screen toward the wall, lens toward Jade
const J0 = [1.18, -0.22], JH = [0.86, -0.56];                 // Jade dancing (start) -> backed up to the mirror (hit)
const MIR = [0.58, -0.88];                                    // Mom's tall standing mirror, behind Jade on the phone's line
const JS = [0.95, -0.45];                                     // Jade after the crash (stepped forward off the mirror)
const BF = [-0.42, -0.42];                                    // Bean on the floor with his blocks
const BS = [-0.32, -0.4];                                     // Bean standing
const MDOOR = [-1.05, -0.05];                                 // Mom just inside, lights on
const MP = [0.22, 0.12];
const JT = [0.78, -0.12];                                    // Jade showing Mom the phone (far enough from Mom that the bodies never touch)
const JG = [1.75, 0.38];                                     // Jade at the shelf, grabbing the phone                                      // Mom in the middle of the room, between the kids and the shelf
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const PH2 = [PH[0], PH[2]];
const FJP = faceTo(J0, PH2);                                  // Jade facing her phone
const FMIR = faceTo(MIR, PH2);                                // the mirror faces the phone (and Jade)
const FJB = faceTo(JS, BS), FBJ = faceTo(BS, JS), FBM = faceTo(BS, MP);
const FREL = FJP - 20;                                        // Jade says her line half-turned: body between the phone and Bean, head to Bean (the phone sees her face)
const FMPT = faceTo(MP, JT), FTM = faceTo(JT, MP), FBT = faceTo(BS, JT);
const FMD = faceTo(MDOOR, [0.3, -0.4]), FMPJ = faceTo(MP, JS), FMPB = faceTo(MP, BS), FMPS = faceTo(MP, PH2);
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a, kneeL: Math.max(0, -a) * 0.9 + 6, kneeR: Math.max(0, a) * 0.9 + 6 }; };
const HIPS = { armL: [-6, 34, 0], elbowL: 95, armR: [-6, 34, 0], elbowR: 95 };              // hands on hips (bent elbows)
const CROSS = { armL: [62, -18, 0], elbowL: 105, armR: [58, -24, 0], elbowR: 110 };         // arms crossed
const MOM_POINT = (k = 1) => ({ armL: [-6, 18, 0], elbowL: 18, armR: [lerp(-6, 82, k), lerp(20, 2, k), 0], elbowR: lerp(16, 6, k) });

// Jade's dance: a little TikTok-style routine (hip sway, arm waves with bent elbows, knee pops); ph = phase in seconds
function dance(ph) {
  const b = ph * 2 * PI * 1.05, s = sin(b), c2 = sin(b * 2), hit = Math.max(0, sin(b * 2 + 0.6));
  return { armL: [lerp(40, 150, (s + 1) / 2), 30 + 20 * c2, 0], elbowL: 60 + 50 * Math.max(0, -s), armR: [lerp(150, 40, (s + 1) / 2), 30 - 20 * c2, 0], elbowR: 60 + 50 * Math.max(0, s),
    torso: [4 * c2, 14 * s, 6 * s], head: [6 * hit, -10 * s, 8 * s], legL: 10 * Math.max(0, s), kneeL: 26 * Math.max(0, s), legR: 10 * Math.max(0, -s), kneeR: 26 * Math.max(0, -s), lift: 0.02 * hit };
}
const sinkBy = (ch, k) => ch.group.position.y -= k;

// ---- shared camera setups
const phoneCam = { pos: [2.3, 1.22, 0.98], look: [0.95, 0.85, -0.45], fov: 46, focus: [0.95, 0.75, -0.45], dolly: [0, 0, 0] };   // behind the phone: its screen in the foreground
const povCam = { pos: [2.06, 1.06, 0.69], look: [0.82, 0.62, -0.62], fov: 58, focus: [0.95, 0.75, -0.45], dolly: [0, 0, 0] };   // the phone's own view (the replay)
const mirCam = { pos: [1.15, 0.95, 0.25], look: [0.62, 0.75, -0.86], fov: 50, focus: [0.62, 0.75, -0.86] };
const jadeCam = { on: 'jade', dist: 0.95, yaw: -14, pitch: 2, fov: 44 };
const jadeCU = { on: 'jade', dist: 0.78, yaw: -8, pitch: 2, fov: 42 };
const beanCam = { on: 'bean', dist: 0.9, yaw: 16, pitch: 2, fov: 44 };
const beanFloor = { pos: [-0.05, 0.62, 0.45], look: [-0.42, 0.42, -0.42], fov: 50, focus: 'bean' };
const momCam = { on: 'mom', dist: 1.2, yaw: -20, pitch: 4, fov: 46 };
const twoCam = { pos: [0.3, 1.05, 1.15], look: [0.35, 0.72, -0.45], fov: 56, focus: [0.4, 0.8, -0.4] };
const backCam = { pos: [1.45, 1.15, 0.95], look: [0.5, 0.85, -0.2], fov: 58, focus: 'jade' };            // Jade in front, Mom behind with Bean
const shelfCU = { pos: [1.62, 1.08, 0.42], look: [2.1, 1.04, 0.74], fov: 34, focus: [2.1, 1.04, 0.74], dolly: [0.04, 0, 0.03] };   // close on the phone on the shelf (its back: the red light)

// ---- props built in code (setup runs once)
export function setup(s) {
  const T = s.THREE;                                                   // three.js handed in by the stage (see beforeRender)
  // the room's own coffee table, cake and toys are not in this story
  s.hideList = ['Cake', 'CakePlate', 'CakeStandFoot', 'BlanketLump', 'TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop', 'ToyBall'];
  s.books = []; s.room.traverse(o => { if (/^Book[12]_/.test(o.name)) s.books.push(o); });   // clear the phone's shelf and the one under it (the camera looks from inside)

  // ---- Jade: long chestnut hair, headphones on, no beanie; lilac hoodie
  const jg = s.jade.group, gN = n => jg.getObjectByName(n);
  const hat = gN('Hat'); if (hat) s.jadeHat = hat;
  let hairMat = null; jg.traverse(o => { if (o.isMesh && o.material?.name === 'teen_hair') { hairMat = o.material; } if (o.isMesh && o.material?.name === 'teen_top') o.material.color.set('#9a7be0'); });
  if (hairMat) hairMat.color.set('#6b3a22');
  const head = s.jade.head, hc = '#6b3a22';
  const hair = (dims, pos, rot = [0, 0, 0]) => { const m = s.prim('box', dims, { color: hc, rough: 0.7, parent: head, pos, rot }); if (hairMat) m.material = hairMat; return m; };
  hair([0.29, 0.34, 0.08], [0, 0.04, -0.12]);                                  // long hair down the back, past the shoulders
  hair([0.055, 0.25, 0.09], [0.142, 0.06, 0.0], [0, 0, rad(4)]);              // side strands framing the face
  hair([0.055, 0.25, 0.09], [-0.142, 0.06, 0.0], [0, 0, rad(-4)]);
  hair([0.24, 0.05, 0.05], [0, 0.215, 0.128], [rad(-12), 0, 0]);             // fringe

  // ---- the phone (one for the shelf, one for Jade's hand, one more in her hoodie pocket for the loop)
  const rt = s.phoneRT = new T.WebGLRenderTarget(270, 480, { type: T.HalfFloatType, samples: 4 });
  s.phoneCamera = new T.PerspectiveCamera(58, 270 / 480, 0.03, 30);
  const recCanvas = (lbl) => s.label(s.scene, lbl, { w: 0.06, h: 0.016, color: '#ffffff', font: 'bold 150px "DejaVu Sans", sans-serif', emissive: 1.2,
    draw: (c, cv) => { c.fillStyle = '#ff2020'; c.beginPath(); c.arc(cv.height * 0.5, cv.height * 0.5, cv.height * 0.32, 0, 2 * PI); c.fill(); } });
  const phone = (withScreen) => {
    const g = s.prim('group', []);
    s.prim('box', [0.074, 0.15, 0.01], { color: '#24223a', rough: 0.35, metal: 0.3, parent: g });                     // case (lilac back plate below)
    s.prim('box', [0.07, 0.146, 0.002], { color: '#c9b6ff', rough: 0.5, parent: g, pos: [0, 0, -0.0055] });
    s.prim('cyl', [0.009, 0.009, 0.004], { color: '#0a0a12', rough: 0.2, metal: 0.6, parent: g, pos: [-0.02, 0.055, -0.0075], rot: [PI / 2, 0, 0] });   // lens
    g.light = s.prim('sphere', [0.0035], { color: '#ff2a2a', emissive: '#ff2a2a', ei: 4, parent: g, pos: [0.0, 0.055, -0.0075] });                    // the red recording light (seen from Jade's side)
    if (withScreen) {
      const scr = new T.Mesh(new T.PlaneGeometry(0.066, 0.14), new T.MeshBasicMaterial({ map: rt.texture, toneMapped: true }));
      scr.position.set(0, 0, 0.0052); g.add(scr); g.screen = scr; s.rest.set(scr, { p: scr.position.clone(), q: scr.quaternion.clone(), s: scr.scale.clone(), v: true });
      const rec = recCanvas('     REC'); s.scene.remove(rec); g.add(rec); rec.position.set(0, 0.058, 0.0058); g.rec = rec;
      s.rest.set(rec, { p: rec.position.clone(), q: rec.quaternion.clone(), s: rec.scale.clone(), v: true });
    }
    return g;
  };
  s.phShelf = phone(true); s.phHand = phone(true); s.phPocket = phone(false);
  // propped on the shelf, leaning back against a book; lens (−z) toward Jade
  const yaw = Math.atan2(J0[0] - PH[0], J0[1] - PH[2]) + PI;           // +z (screen) away from Jade
  s.phShelf.position.set(PH[0], PH[1] + 0.075, PH[2]); s.phShelf.rotation.set(0, yaw, 0, 'YXZ'); s.phShelf.rotateX(rad(-8));
  s.rest.set(s.phShelf, { p: s.phShelf.position.clone(), q: s.phShelf.quaternion.clone(), s: s.phShelf.scale.clone(), v: true });
  // the phone camera sits at the lens and looks where the lens looks
  s.phoneLens = () => { s.phShelf.updateWorldMatrix(true, false); const p = new T.Vector3(-0.02, 0.055, -0.03).applyMatrix4(s.phShelf.matrixWorld); return p; };

  // ---- Mom's tall standing mirror (cheval): oval glass in a white frame on two posts; cracks + shards after the crash
  const mg = s.mirror = s.prim('group', [], { pos: [MIR[0], 0, MIR[1]], rot: [0, rad(FMIR), 0] });
  const tilt = s.mirTilt = s.prim('group', [], { parent: mg, pos: [0, 0.82, 0] });
  for (const x of [-0.33, 0.33]) { s.prim('cyl', [0.022, 0.026, 1.62], { color: '#f3ead8', rough: 0.45, parent: mg, pos: [x, 0.81, 0] }); s.prim('box', [0.06, 0.03, 0.42], { color: '#f3ead8', rough: 0.45, parent: mg, pos: [x, 0.015, 0] }); }
  const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.03, 12, 64), new T.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.4 })); ring.scale.set(0.58, 1.48, 1); ring.castShadow = true; tilt.add(ring);
  const glass = s.glass = new T.Mesh(new T.CircleGeometry(0.5, 64), new T.MeshStandardMaterial({ color: '#dfe8f2', roughness: 0.04, metalness: 1.0, envMapIntensity: 1.6 }));
  glass.scale.set(0.57, 1.47, 1); glass.position.z = 0.004; tilt.add(glass);
  const crack = s.crack = s.label(tilt, '', { w: 0.6, h: 1.5, px: 600, color: '#fff', draw: (c, cv) => {
    const cx = cv.width * 0.46, cy = cv.height * 0.6; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineCap = 'round';
    let seed = 7; const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI + r() * 0.3; let x = cx, y = cy; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += cos(a + (r() - 0.5) * 0.5) * (40 + r() * 70); y += sin(a + (r() - 0.5) * 0.5) * (60 + r() * 110); c.lineTo(x, y); c.lineWidth = Math.max(2, 7 - k); } c.stroke(); }
    for (let ring2 = 1; ring2 <= 3; ring2++) { c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 * PI, rr = ring2 * (50 + r() * 22); const x = cx + cos(a) * rr * 0.8, y = cy + sin(a) * rr * 1.3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(30,30,40,0.55)'; c.beginPath(); c.ellipse(cx, cy, 34, 46, 0, 0, 2 * PI); c.fill();            // the hole where her back hit
  } });
  crack.position.z = 0.008; crack.material.depthWrite = false;
  s.rest.set(crack, { p: crack.position.clone(), q: crack.quaternion.clone(), s: crack.scale.clone(), v: true });
  s.shards = [];
  let sd = 3; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
  for (let i = 0; i < 16; i++) {
    const m = new T.Mesh(new T.CircleGeometry(0.03 + 0.04 * r(), 3), new T.MeshStandardMaterial({ color: '#e6eef8', roughness: 0.05, metalness: 1, side: T.DoubleSide, envMapIntensity: 1.6 }));
    s.scene.add(m); m.userData = { a: r() * 2 * PI, d: 0.08 + 0.45 * r(), spin: r() * 6, y0: 0.55 + 0.6 * r(), rz: r() * PI };
    s.shards.push(m);
  }
  // Bean's blocks on the floor
  s.blocks = [['#e8473c', -0.12, -0.25, 0], ['#3f8ee8', -0.03, -0.34, 0], ['#f2c23a', -0.08, -0.29, 0.1]].map(([col, x, z, y]) => s.prim('box', [0.09, 0.09, 0.09], { color: col, rough: 0.6, pos: [x, 0.045 + y, z], rot: [0, rad(20 * x * 10), 0] }));
}

// live phone screen: render the phone camera's view into the screen texture just before the frame is drawn (main.js beforeRender)
export function beforeRender(s) {
  if (!s.phoneLive) return;
  const cam = s.phoneCamera, lens = s.phoneLens();
  cam.position.copy(lens); cam.lookAt(J0[0] - 0.12, 0.66, J0[1] - 0.2); cam.updateMatrixWorld(true);
  const vis = [s.phShelf.visible, s.phHand.visible]; s.phShelf.visible = false; s.phHand.visible = false;
  const r = s.renderer, prev = r.getRenderTarget(); r.setRenderTarget(s.phoneRT); r.render(s.scene, cam); r.setRenderTarget(prev);
  s.phShelf.visible = vis[0]; s.phHand.visible = vis[1];
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'crash', 'broke', 'relax', 'noise', 'smashed', 'floor', 'tablet', 'bro', 'shelf', 'reason', 'dance', 'best', 'replay', 'oops', 'busted', 'week', 'follow', 'loop'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
// mirror states: 0 whole, 1 cracked (+ shards on the floor); k = crash progress 0..1 for the falling shards
function mirror(s, c, cracked, k = 1, wob = 0) {
  s.mirTilt.rotation.set(rad(wob * 6 * sin(c.T * 30) * Math.exp(-wob * 0)), 0, rad(wob * 3 * sin(c.T * 23)));
  s.crack.visible = cracked; s.crack.scale.setScalar(cracked ? lerp(0.4, 1, easeOut(sat(k * 3))) : 1);
  const f = rad(FMIR), fx = sin(f), fz = cos(f), rx = cos(f), rz = -sin(f);
  s.shards.forEach((m, i) => {
    const u = m.userData; m.visible = cracked;
    const kk = sat(k * 1.4 - (i % 5) * 0.06), fall = easeIn(kk);
    const lx = cos(u.a) * u.d * 0.8, lz = 0.12 + Math.abs(sin(u.a)) * u.d;                   // land in front of the mirror, spread sideways
    const y = lerp(u.y0, 0.004, fall), px = MIR[0] + rx * lx * kk + fx * lz * kk, pz = MIR[1] + rz * lx * kk + fz * lz * kk;
    m.position.set(px, y, pz); m.rotation.set(kk < 1 ? u.spin * kk * 3 : -PI / 2, u.rz, kk < 1 ? u.spin * kk : 0);
  });
}
export function base(s, c) {
  const i = I[c.id];
  for (const nm of s.hideList) { const o = s.obj(nm); if (o) o.visible = false; }
  for (const b of s.books) b.visible = false;
  if (s.jadeHat) s.jadeHat.visible = false;
  s.setClock('8:47');
  const lit = i >= I.noise && c.id !== 'replay' && c.id !== 'loop'; s.setLights(lit ? 1 : 0); s.setDoor(c.id === 'noise' ? 1 : 0);
  s.mom.group.visible = i >= I.noise && i <= I.follow && c.id !== 'replay';
  s.phShelf.visible = i <= I.best || c.id === 'loop'; s.phHand.visible = false; s.phPocket.visible = false;
  s.phShelf.light.visible = Math.floor(c.T * 2) % 2 === 0;                                 // the red light blinks
  if (s.phShelf.rec) s.phShelf.rec.visible = Math.floor(c.T * 2) % 2 === 0;
  s.phoneLive = false;
  mirror(s, c, i >= I.crash && c.id !== 'loop');
  s.blocks.forEach(b => b.visible = true);
}
// held phone in Jade's (right) hand: screen toward whoever she shows it to
function holdPhone(ch, g, { x = 0, y = -0.24, z = 0.05, rx = -90, ry = 0, rz = 0, sc = 1.25 } = {}) {
  ch.hold('ph' + g.uuid, g, true, 'R'); g.visible = true; g.position.set(x, y, z); g.rotation.set(rad(rx), rad(ry), rad(rz)); g.scale.setScalar(sc / ch.scale); return g;
}
// Bean on the floor (legs out), building blocks
function beanFloorPose(s, c, extra = {}, face = { eyes: 'open', brows: 'raised', mouth: 'smile', look: [0.2, -0.4] }) {
  const b = s.bean.at(BF[0], BF[1], 72, -0.25).pose({ legL: 86, legR: 84, kneeL: 6, kneeR: 10, torso: [12, 0, 0], armL: [55, 10, 0], elbowL: 45 + 8 * sin(c.T * 3), armR: [50, 14, 0], elbowR: 50 - 8 * sin(c.T * 3), head: [-14, 0, 0], ...extra }).expr(face);
  return b;
}
const jadeAt = (s, p, f) => s.jade.at(p[0], p[1], f);

export const beats = [
  // 1 ─ HOOK: behind the phone on the shelf: its screen shows Jade dancing, REC blinking; the real Jade beyond, Mom's mirror right behind her.
  //     Bean on the floor: "Jade! WATCH OUT! Mom's MIRROR!"  She keeps dancing, backing up.
  { id: 'hook', line: 'L01', music: 'sneak', pad: [0.07, 0.1], cutAt: ['w:out-0.1'],
    shots: [phoneCam, { pos: [0.3, 0.62, -0.2], look: [-0.42, 0.45, -0.42], fov: 50, focus: 'bean' }],
    sfx: [{ at: 0.0, name: 'pop', gain: 0.35 }, { at: 'w:mirror', name: 'sting', gain: 0.35 }],
    act(s, c) {
      s.phoneLive = true;
      const back = easeInOut(seg(c.t, 0.2, c.dur)), P = mix2(J0, JH, back * 0.88);
      jadeAt(s, P, FJP + 8 * sin(c.T * 3)).pose(dance(c.T)).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const shout = c.t > c.w('jade') - 0.1;
      if (!shout) beanFloorPose(s, c);
      else beanFloorPose(s, c, { armL: [95, 24, 0], elbowL: 25, armR: [70, -10, 0], elbowR: 30, torso: [4, 18, 0], head: [-4, 30, 0] }, { eyes: 'shock', brows: 'worried', mouth: 'scream', look: [0.7, 0.2] });
    } },
  // 2 ─ CRASH: one last move, her back hits the glass. It cracks, shards rain down. Jade freezes mid-pose.
  { id: 'crash', dur: 1.2, music: 'stop', cuts: 2,
    shots: [{ pos: [1.55, 0.95, 0.15], look: [0.75, 0.8, -0.68], fov: 50, focus: 'jade' }, { pos: [0.1, 0.55, 0.55], look: [0.55, 0.45, -0.75], fov: 52, focus: [0.6, 0.3, -0.7] }],
    sfx: [{ at: 0.18, name: 'thud', gain: 0.7 }, { at: 0.2, name: 'crash', gain: 1.0 }, { at: 0.55, name: 'clink', gain: 0.5 }, { at: 0.78, name: 'clink', gain: 0.4 }],
    act(s, c) {
      const k = sat((c.t - 0.2) / 0.8), P = c.t < 0.2 ? mix2(mix2(J0, JH, 0.88), JH, c.t / 0.2) : mix2(JH, JS, easeOut(sat((c.t - 0.3) / 0.6)));
      mirror(s, c, c.t >= 0.2, k, c.t >= 0.2 ? Math.exp(-(c.t - 0.2) * 5) : 0);
      const jolt = c.t >= 0.2 ? Math.exp(-(c.t - 0.2) * 8) : 0;
      jadeAt(s, P, FJP).pose(c.t < 0.2 ? dance(c.T) : { armL: [100, 40, 0], elbowL: 70, armR: [100, 40, 0], elbowR: 70, torso: [-8 + 14 * jolt, 0, 0], head: [8, 0, 0], legL: 12, kneeL: 20, kneeR: 10, lift: 0.04 * jolt, auto: { blink: false } })
        .expr(c.t < 0.2 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'shock', brows: 'worried', mouth: 'teeth' });
      beanFloorPose(s, c, { armL: [120, 30, 0], elbowL: 40, armR: [120, 30, 0], elbowR: 40, torso: [-4, 18, 0], head: [-2, 30, 0] }, { eyes: 'shock', brows: 'worried', mouth: 'o', look: [0.7, 0.1] });
    } },
  // 3 ─ Bean scrambles to his feet: "You BROKE it!"
  { id: 'broke', line: 'L02', pad: [0.05, 0.15], cutAt: ['w:broke-0.05'],
    shots: [{ pos: [0.12, 0.82, 0.78], look: [-0.36, 0.6, -0.4], fov: 54, focus: 'bean' }, beanCam],
    sfx: [{ at: 0.1, name: 'step', gain: 0.5 }, { at: 'w:broke', name: 'boing', gain: 0.3 }],
    act(s, c) {
      const up = easeOut(seg(c.t, 0.05, 0.55)), P = mix2(BF, BS, up);
      s.bean.at(P[0], P[1], lerp(72, FBJ, up), lerp(-0.25, 0, up)).pose({ legL: lerp(86, 0, up), legR: lerp(84, 0, up), kneeL: lerp(6, 0, up) + 40 * sin(up * PI), kneeR: lerp(10, 0, up) + 40 * sin(up * PI), torso: [lerp(12, 0, up), 0, 0],
        armL: [lerp(40, 95, up), 20, 0], elbowL: lerp(60, 15, up), armR: [lerp(40, 70, up), lerp(10, -6, up), 0], elbowR: 20, head: [lerp(-10, 4, up), 0, 0] })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [0.6, 0] });
      jadeAt(s, JS, lerp(FJP - 20, FREL, smooth(seg(c.t, 0.3, c.dur)))).pose({ armL: [60, 20, 0], elbowL: 80, armR: [70, 20, 0], elbowR: 90, head: [-6, -40, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [-0.6, 0] });
    } },
  // 4 ─ Jade turns to Bean, cool as anything, points at him: "Relax. YOU'RE getting blamed for this."  (the phone on the shelf is still recording)
  { id: 'relax', line: 'L03', pad: [0.05, 0.25], cutAt: ['w:youre-0.05'],
    shots: [{ ...jadeCam, yaw: -30 }, phoneCam],
    sfx: [{ at: 'w:youre', name: 'tick', gain: 0.4 }, { at: 'w:this', name: 'sting', gain: 0.35 }],
    act(s, c) {
      s.phoneLive = true;
      const pt = backOut(seg(c.t, c.w('youre') - 0.2, c.w('youre') + 0.05));
      jadeAt(s, JS, FREL).pose({ armL: [-4, 30, 0], elbowL: 95, armR: [lerp(-4, 80, pt), lerp(-30, -50, pt), 0], elbowR: lerp(95, 12, pt), torso: [0, -8, 6], head: [4, -25, 10 * sin(c.t * 2)] })
        .expr(c.t < c.w('youre') ? { eyes: 'half', brows: 'raised', mouth: 'smile' } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.3, 0] });
      s.bean.at(BS[0], BS[1], FBJ).pose({ armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20, head: [6, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
    } },
  // 5 ─ click: the light snaps on, the door swings. Mom: "What was that NOISE?!"
  { id: 'noise', line: 'L04', music: 'stop', pad: [0.25, 0.2],
    shots: [{ on: 'mom', dist: 1.2, yaw: -6, pitch: 2, fov: 46 }],
    sfx: [{ at: 0.02, name: 'click', gain: 0.8 }, { at: 0.05, name: 'creak', gain: 0.4 }, { at: 'w:noise', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.15, 0.45));
      s.mom.at(MDOOR[0], MDOOR[1], FMD).pose({ armL: [lerp(-6, 40, pt), 30, 0], elbowL: lerp(16, 100, pt), armR: [lerp(-6, 40, pt), 30, 0], elbowR: lerp(16, 100, pt), head: [-4, 0, 0], torso: [-4 * pt, 0, 0] })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'o', look: [0.4, 0.2] });
      jadeAt(s, JS, FJB).pose({ ...HIPS }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth' });
      s.bean.at(BS[0], BS[1], FBJ).pose({ head: [6, -30, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'o' });
    } },
  // 6 ─ Jade's instant fake-upset face, hands to her cheeks, then a pointing finger: "Mom! Bean SMASHED your mirror!"
  { id: 'smashed', line: 'L05', music: 'spooky', pad: [0.05, 0.2], cutAt: ['w:bean-0.05'],
    shots: [{ ...jadeCU, yaw: 30 }, { pos: [0.55, 0.95, 0.35], look: [-0.32, 0.75, -0.4], fov: 48, focus: 'bean' }],
    sfx: [{ at: 'w:smashed', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const pt = backOut(seg(c.t, c.w('bean') - 0.15, c.w('bean') + 0.1)), fj = faceTo(JS, MDOOR);
      jadeAt(s, JS, lerp(fj, FJB + 10, pt)).pose(pt < 0.5
        ? { armL: [140, -20, 0], elbowL: 140, armR: [140, -20, 0], elbowR: 140, head: [6, 0, 6 * sin(c.T * 9)], torso: [4, 0, 0] }
        : { armL: [140, -20, 0], elbowL: 140, armR: [86, -2, 0], elbowR: 10, head: [2, 10, 0], torso: [0, 0, 0] })
        .expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', blush: 0.4 });
      s.mom.at(MDOOR[0], MDOOR[1], FMD).pose({ ...HIPS, head: [-6, 0, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown' });
      s.bean.at(BS[0], BS[1], lerp(faceTo(BS, MDOOR), FBJ, smooth(seg(c.t, c.w('bean') - 0.55, c.w('bean') - 0.05)))).pose({ armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [0.3, 0] });
    } },
  // 7 ─ Bean, arms out: "WHAT? I was on the FLOOR!"  (points down at his blocks)
  { id: 'floor', line: 'L06', pad: [0.05, 0.2], cutAt: ['w:i-0.05'],
    shots: [beanCam, { ...beanCam, yaw: -40, dist: 1.05, pitch: 10 }],
    sfx: [{ at: 'w:what', name: 'boing', gain: 0.3 }],
    act(s, c) {
      const pt = smooth(seg(c.t, c.w('floor') - 0.2, c.w('floor') + 0.1));
      s.bean.at(BS[0], BS[1], faceTo(BS, MDOOR) + 10).pose(pt < 0.5
        ? { armL: [70, 50, 0], elbowL: 70 + 14 * sin(c.T * 12), armR: [70, 50, 0], elbowR: 70 - 14 * sin(c.T * 12), head: [6, 0, 8 * sin(c.T * 6)] }
        : { armL: [-6, 30, 0], elbowL: 20, armR: [30, 10, 0], elbowR: 10, head: [-10, 0, 0], torso: [8, 0, 0] })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.2, pt > 0.5 ? -0.6 : 0] });
      jadeAt(s, JS, FJB + 30).pose(CROSS).expr({ eyes: 'half', brows: 'raised', mouth: 'flat' });
    } },
  // 8 ─ Mom walks in, points at Bean: "Bean. No TABLET for a week."
  { id: 'tablet', line: 'L07', music: 'stop', pad: [0.05, 0.25], cutAt: ['w:tablet-0.1'],
    shots: [{ pos: [-0.1, 1.55, 2.1], look: [-0.2, 1.2, -0.3], fov: 60, focus: 'mom' }, momCam],
    sfx: [{ at: 0.05, name: 'step', gain: 0.5 }, { at: 0.35, name: 'step', gain: 0.5 }, { at: 'w:week', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const go = smooth(seg(c.t, 0, 0.7)), P = mix2(MDOOR, MP, go), pt = backOut(seg(c.t, c.w('no') - 0.2, c.w('no') + 0.05));
      s.mom.at(P[0], P[1], go < 1 ? faceTo(MDOOR, MP) : FMPB).pose({ ...MOM_POINT(pt), head: [-10, 0, 0], ...(go > 0 && go < 1 ? walk(c, 0.8, 9) : {}) }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0, 0.5] });
      s.bean.at(BS[0], BS[1], FBM).pose({ armL: [-6, 30, 0], elbowL: 18, armR: [-6, 30, 0], elbowR: 18, head: [14, 0, 0] }).expr(c.t > c.w('week') ? { eyes: 'sad', brows: 'sad', mouth: 'frown' } : { eyes: 'shock', brows: 'worried', mouth: 'o' });
      jadeAt(s, JS, FJB + 30).pose(CROSS).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 9 ─ behind Mom's back, Jade wiggles her fingers at Bean: "Sorry, little bro." (whisper)
  { id: 'bro', line: 'L08', music: 'comedy', pad: [0.05, 0.2],
    shots: [{ pos: [0.3, 1.05, 1.1], look: [0.85, 0.9, -0.4], fov: 50, focus: 'jade' }, { ...jadeCU, yaw: 20 }],
    sfx: [{ at: 'w:bro', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      s.mom.at(MP[0], MP[1], FMPB).pose({ ...MOM_POINT(1), head: [-10, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown' });
      const wig = sin(c.T * 18) * 12;
      jadeAt(s, JS, FJB + 6).pose({ armL: [-4, 30, 0], elbowL: 95, armR: [70, 18, 0], elbowR: 95, torso: [0, -6, 4], head: [6, -6, 10] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.4, -0.1] });
      s.jade.elbowR.rotation.z = rad(wig * 0.4);
      s.bean.at(BS[0], BS[1], FBM).pose({ head: [14, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
    } },
  // 10 ─ [REHOOK] Mom turns away... stops. Blink, blink: the red light on the shelf. "Hmm. Why is your PHONE on the shelf?"
  { id: 'shelf', line: 'L09', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:why-0.05', 'w:phone-0.05', 'w:shelf'],
    shots: [{ pos: [1.45, 1.35, 0.85], look: 'mom', fov: 46, focus: 'mom' }, shelfCU, { ...jadeCU, yaw: 40, dist: 0.85 }, { pos: [1.45, 1.35, 0.85], look: 'mom', fov: 44, focus: 'mom' }],
    sfx: [{ at: 'w:hmm', name: 'tick', gain: 0.5 }, { at: 'w:phone', name: 'blip', gain: 0.4 }, { at: 'w:shelf', name: 'sting', gain: 0.4 }],
    act(s, c) {
      const turn = smooth(seg(c.t, 0.0, 0.6));
      s.mom.at(MP[0], MP[1], lerp(FMPB, FMPS, turn)).pose({ armL: [-6, 18, 0], elbowL: 20, armR: [lerp(82, 40, turn), 10, 0], elbowR: lerp(6, 110, turn), head: [-4, 10 * turn, 6 * turn] })
        .expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [0.5, 0.2] });
      const drop = c.t > c.w('phone');
      jadeAt(s, JS, FJB + 30).pose(drop ? { armL: [60, -10, 0], elbowL: 110, armR: [58, -14, 0], elbowR: 115, head: [4, 20, 0] } : CROSS)
        .expr(drop ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [0.6, 0] } : { eyes: 'half', brows: 'raised', mouth: 'smirk' });
      s.bean.at(BS[0], BS[1], FBM).pose({ head: [10, 20, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'flat', look: [0.5, 0.2] });
    } },
  // 11 ─ Jade scratches the back of her head (elbow way up), too fast: "Uh... no REASON."
  { id: 'reason', line: 'L10', pad: [0.05, 0.2],
    shots: [{ ...jadeCU, yaw: 40, dist: 0.85 }],
    sfx: [{ at: 'w:reason', name: 'squeak', gain: 0.3 }],
    act(s, c) {
      jadeAt(s, JS, faceTo(JS, MP)).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [165, 30, 0], elbowR: 125 + 10 * sin(c.T * 16), head: [2, 8, -6], torso: [0, 0, -4] })
        .expr({ eyes: 'happy', brows: 'worried', mouth: 'teeth', blush: 0.5 });
      s.mom.at(MP[0], MP[1], FMPJ).pose({ armL: [-6, 18, 0], elbowL: 20, armR: [40, 10, 0], elbowR: 110 }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
      s.bean.at(BS[0], BS[1], FBJ).pose({}).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 12 ─ Mom, sweet and sly, hands clasped: "Filming a DANCE? I'd LOVE to see it."
  { id: 'dance', line: 'L11', music: 'spooky', pad: [0.05, 0.25], cutAt: ['w:id-0.05'],
    shots: [{ ...momCam, yaw: -34, dist: 1.1 }, { ...jadeCam, yaw: 40 }],
    sfx: [{ at: 'w:dance', name: 'ding', gain: 0.3 }],
    act(s, c) {
      s.mom.at(MP[0], MP[1], FMPJ).pose({ armL: [52, -20, 0], elbowL: 100, armR: [52, -20, 0], elbowR: 100, head: [-4, 0, 8 * sin(c.t * 2)], torso: [4, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
      const perk = smooth(seg(c.t, c.w('love') - 0.2, c.w('love') + 0.3));
      jadeAt(s, JS, faceTo(JS, MP)).pose(perk > 0.5 ? { armL: [40, 20, 0], elbowL: 90, armR: [40, 20, 0], elbowR: 90, head: [-6, 0, 6] } : { armL: [-4, 26, 0], elbowL: 20, armR: [-4, 26, 0], elbowR: 20, head: [4, 0, 0] })
        .expr(perk > 0.5 ? { eyes: 'wide', brows: 'raised', mouth: 'grin' } : { eyes: 'open', brows: 'worried', mouth: 'flat' });
      s.bean.at(BS[0], BS[1], FBM).pose({}).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
    } },
  // 13 ─ Jade lights up, snatches the phone off the shelf, hurries back and holds it out to Mom: "Okay! It's my BEST one EVER! Watch!"
  { id: 'best', line: 'L12', pad: [0.05, 0.15], cutAt: ['w:its-0.05', 'w:watch-0.1'],
    shots: [{ pos: [1.0, 1.2, 1.25], look: [1.7, 1.0, 0.42], fov: 50, focus: 'jade' }, { pos: [-0.1, 1.1, -0.62], look: 'jade', fov: 46, focus: 'jade' }, { ...momCam, yaw: -45, dist: 1.0, pitch: 0 }],
    sfx: [{ at: 0.05, name: 'whoosh', gain: 0.5 }, { at: 'w:ever', name: 'sparkle', gain: 0.4 }, { at: 'w:watch', name: 'click', gain: 0.5 }],
    act(s, c) {
      const atShelf = c.t < c.w('its') - 0.05, grab = c.t > 0.35, show = smooth(seg(c.t, c.w('watch') - 0.3, c.w('watch') + 0.1));
      s.phShelf.visible = !grab;
      let j;
      if (atShelf) {
        const reach = backOut(seg(c.t, 0.1, 0.4)), back = smooth(seg(c.t, 0.4, 0.9));
        j = jadeAt(s, JG, lerp(faceTo(JG, PH2), faceTo(JG, JT), back)).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [lerp(30, 70, reach) - 30 * back, 10, 0], elbowR: lerp(70, 15, reach) + 60 * back, head: [-4, 0, 0], ...(back > 0 ? walk(c, back) : {}) })
          .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      } else {
        j = jadeAt(s, JT, FTM).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [lerp(40, 72, show), lerp(10, -6, show), 0], elbowR: lerp(90, 22, show), head: [-6, 0, 6 * sin(c.T * 4)], lift: c.t > c.w('ever') ? Math.abs(sin((c.t - c.w('ever')) * 9)) * 0.025 : 0 })
          .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      }
      if (grab) holdPhone(j, s.phHand, { rx: atShelf ? -60 : -90 + 70 * show, ry: 180, rz: 0 });
      s.mom.at(MP[0], MP[1], FMPT).pose({ ...CROSS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      s.bean.at(BS[0], BS[1], FBT).pose({}).expr({ eyes: 'open', brows: 'raised', mouth: 'o' });
    } },
  // 14 ─ THE REPLAY, through the phone's own camera (REC frame on screen): the dance, the backwards step, the CRASH... and her own voice:
  //      "Relax. YOU'RE getting blamed for this."
  { id: 'replay', line: 'L03', pad: [1.25, 0.25], cuts: 1,
    shots: [povCam],
    cards: [{ style: 'rec', text: 'PLAYING', at: 0, t0: 6 }],
    sfx: [{ at: 0.0, name: 'blip', gain: 0.4 }, { at: 0.52, name: 'thud', gain: 0.45 }, { at: 0.54, name: 'crash', gain: 0.6 }],
    act(s, c) {
      const hitT = 0.52;
      const P = c.t < hitT ? mix2(mix2(J0, JH, 0.7), JH, c.t / hitT) : mix2(JH, JS, easeOut(sat((c.t - hitT - 0.1) / 0.6)));
      mirror(s, c, c.t >= hitT, sat((c.t - hitT) / 0.8), c.t >= hitT ? Math.exp(-(c.t - hitT) * 5) : 0);
      const speaking = c.t > 1.2, turn = smooth(seg(c.t, 1.1, 1.5)), pt = backOut(seg(c.t, 1.25 + 1.2, 1.25 + 1.45));
      const j = jadeAt(s, P, c.t < 1.1 ? FJP : lerp(FJP - 20, FREL, turn));
      if (c.t < hitT) j.pose(dance(c.T)).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      else if (!speaking) j.pose({ armL: [100, 40, 0], elbowL: 70, armR: [100, 40, 0], elbowR: 70, torso: [-6, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth' });
      else j.pose({ armL: [-4, 30, 0], elbowL: 95, armR: [lerp(-4, 80, pt), lerp(-30, -50, pt), 0], elbowR: lerp(95, 12, pt), torso: [0, -8, 6], head: [4, -25, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.3, 0] });
      if (c.t < 0.75) beanFloorPose(s, c, { armL: [95, 24, 0], elbowL: 25, armR: [70, -10, 0], elbowR: 30, torso: [4, 18, 0], head: [-4, 30, 0] }, { eyes: 'shock', brows: 'worried', mouth: 'scream', look: [0.7, 0.2] });
      else s.bean.at(BS[0], BS[1], FBJ).pose({ armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
      s.setLights(0); s.phShelf.visible = false;
    } },
  // 15 ─ silence. Jade's grin melts; the phone sinks. "...Oops."
  { id: 'oops', line: 'L13', music: 'stop', pad: [1.0, 0.3], cutAt: ['w:oops-0.45'],
    shots: [{ ...momCam, yaw: -45, dist: 1.0, pitch: 0 }, { ...jadeCU, dist: 0.72, yaw: -40, dolly: [0, 0, -0.06] }],
    sfx: [{ at: 0.02, name: 'scratch', gain: 0.6 }, { at: 'w:oops', name: 'tick', gain: 0.6 }],
    act(s, c) {
      const P = JT, sink = smooth(seg(c.t, c.w('oops') - 0.3, c.w('oops') + 0.3));
      const j = jadeAt(s, P, faceTo(P, MP)).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [lerp(70, 20, sink), -6, 0], elbowR: lerp(25, 80, sink), head: [lerp(-6, 8, sink), 0, 0], auto: { blink: false } })
        .expr(c.t < c.w('oops') - 0.25 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [0.3, 0] });
      holdPhone(j, s.phHand, { rx: -20, ry: 180 });
      s.mom.at(MP[0], MP[1], FMPT).pose({ ...HIPS, head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.3] });
      s.bean.at(BS[0], BS[1], FBM).pose({}).expr({ eyes: 'open', brows: 'raised', mouth: 'smirk' });
    } },
  // 16 ─ Bean jumps, points with both arms: "BUSTED!"
  { id: 'busted', line: 'L14', music: 'comedy', pad: [0.05, 0.2],
    shots: [{ pos: [-0.3, 0.78, 0.6], look: 'bean', fov: 46, focus: 'bean' }],
    sfx: [{ at: 'w:busted', name: 'kaching', gain: 0.4 }],
    act(s, c) {
      const hop = Math.abs(sin(c.t * 8)) * 0.06 * (1 - sat(c.t / 1.2));
      s.bean.at(BS[0], BS[1], 40).pose({ armL: [88, 10, 0], elbowL: 8, armR: [88, -6, 0], elbowR: 8, lift: hop, kneeL: hop * 300, kneeR: hop * 300, head: [6, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      jadeAt(s, JT, FTM).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [20, -6, 0], elbowR: 80, head: [8, 0, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'frown' });
      holdPhone(s.jade, s.phHand, { rx: -20, ry: 180 });
      s.mom.at(MP[0], MP[1], FMPT).pose(HIPS).expr({ eyes: 'half', brows: 'angry', mouth: 'flat' });
    } },
  // 17 ─ Mom's open hand: "Jade. PHONE. Now. For a WEEK." Jade drags her feet and hands it over.
  { id: 'week', line: 'L15', music: 'stop', pad: [0.05, 0.25], cutAt: ['w:phone-0.05', 'w:for-0.05'],
    shots: [{ ...momCam, yaw: -45, dist: 1.1 }, { pos: [1.0, 1.45, 1.9], look: [0.45, 1.0, 0.0], fov: 46, focus: [0.5, 0.95, -0.02] }, { ...jadeCU, yaw: -60, dist: 0.62 }],
    sfx: [{ at: 'w:phone', name: 'thud', gain: 0.4 }, { at: 'w:week', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const hand = smooth(seg(c.t, c.w('phone') - 0.3, c.w('phone') + 0.1)), give = smooth(seg(c.t, c.w('now'), c.w('now') + 0.6));
      const m = s.mom.at(MP[0], MP[1], FMPT).pose({ armL: [-6, 18, 0], elbowL: 18, armR: [lerp(-6, 62, hand), 6, 0], elbowR: lerp(16, 30, hand), head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.3] });
      const P = mix2(JT, [0.66, -0.07], give);
      const j = jadeAt(s, P, FTM).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [lerp(20, 62, give), -6, 0], elbowR: lerp(80, 25, give), head: [12, 0, 0], torso: [8, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
      if (c.t < c.w('now') + 0.6) holdPhone(j, s.phHand, { rx: -20, ry: 180 });
      else { s.phHand.visible = false; s.phPocket.visible = false; const mp = s.phShelf; }
      s.bean.at(BS[0], BS[1], FBT).pose(HIPS).expr({ eyes: 'happy', brows: 'raised', mouth: 'smirk' });
    } },
  // 18 ─ ENDING A: Bean, to us, with a big wave: "Follow for more!"
  { id: 'follow', line: 'L16', music: 'finale', pad: [0.05, 0.2],
    shots: [{ on: 'bean', dist: 0.85, yaw: 0, pitch: 2, fov: 44 }],
    sfx: [{ at: 'w:more', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      s.bean.at(BS[0], BS[1], 8).pose({ armL: [-6, 30, 0], elbowL: 20, armR: [150, 48, 0], elbowR: 12 + 14 * sin(c.T * 12), head: [4, 0, 8 * sin(c.T * 4)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.mom.at(MP[0], MP[1], FMPT).pose(HIPS).expr({ eyes: 'half', brows: 'angry', mouth: 'flat' });
      jadeAt(s, [0.66, -0.07], FTM).pose({ armL: [-4, 26, 0], elbowL: 20, armR: [-4, 26, 0], elbowR: 20, head: [12, 0, 0], torso: [8, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown' });
    } },
  // 19 ─ LOOP: later, lights off. Jade pulls a SECOND phone out of her hoodie, props it on the shelf, starts the dance... -> cut to frame 1
  { id: 'loop', dur: 1.7, music: 'stop', cuts: 2,
    shots: [{ pos: [2.0, 1.15, 0.95], look: [1.6, 1.0, 0.25], fov: 50, focus: 'jade' }, phoneCam],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.4 }, { at: 0.75, name: 'click', gain: 0.4 }],
    act(s, c) {
      const pull = smooth(seg(c.t, 0.05, 0.45)), place = c.t > 0.85;
      s.phShelf.visible = place;
      if (place) s.phoneLive = true;
      const P = place ? mix2([1.6, 0.25], J0, easeOut(sat((c.t - 0.85) / 0.6))) : [1.6, 0.25];
      const j = jadeAt(s, P, place ? FJP : faceTo([1.6, 0.25], PH2)).pose(place ? dance(c.T) : { armL: [-4, 26, 0], elbowL: 20, armR: [lerp(10, 80, pull), lerp(-10, 6, pull), 0], elbowR: lerp(110, 40, pull), head: [4, 0, 0] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0] });
      if (!place) holdPhone(j, s.phPocket, { rx: -60, ry: 180 });
      s.mirTilt.visible = true; mirror(s, c, false);
    } },
];
