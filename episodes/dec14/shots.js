// dec14 — "When your sister EXPOSES the crypto bro"  (older-audience test #2 after dec12; Sister Stories #18; the cozy room at night, ~45 s)
// Pure data + pose functions (no three.js imports at module level) so the same file drives the renderer and tools/retime.mjs.
// Mads 2026-12-10: the big brother is an online "crypto bro" flashing his stuff; his sister crashes it on her own livestream and shows none of it is real.
// Tyler (new teen big brother: sunglasses at night, backwards cap, gold chain, black hoodie) streams to 3 viewers from a ring light + phone on a tripod
// in front of a "penthouse" city backdrop on a stand. Jade (the dec12 teen sister) goes live too and takes him apart: the chain's price tag ($4.99),
// the backdrop falls (Mom's laundry behind it), [REHOOK] his viewer count explodes 3 -> 4,812 laughing, pride trap "show them your crypto wallet" -> $3.12,
// ...oops, Mom from the door: the rental shop wants the sunglasses back. Ending B: Jade's send line, "Follow for more!" on screen.
// Loop: Tyler puts on a SECOND pair of sunglasses and goes live again -> frame 1 (the same stream view).
// Motion rules (Mads on dec12): few, longer shots (one per beat), eased moves, no per-frame jitter; elbows/knees on the bendy rig.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  tyler: { model: 'lib/char_town_teen', scale: 1.16, skin: '#F2B890', bend: true },
  jade:  { model: 'lib/char_town_teen', scale: 1.06, skin: '#F2B890', bend: true },
  mom:   { scale: 1.65, skin: '#EDB48C', bend: true },
};

// ---- blocking marks
const T0 = [0.66, -0.42];                                     // Tyler streaming
const TRI = [0.52, 0.8];                                     // tripod + ring light (the stream camera)
const BD = [0.5, -0.92];                                      // the "penthouse" backdrop stand behind Tyler
const JP = [0.26, -0.8];                                      // Jade peeking past the backdrop with her phone up (frame 1)
const JN = [0.08, -0.3];                                      // Jade next to Tyler (tag, wallet)
const JB = [0.0, -0.78];                                      // Jade at the backdrop's left post (pulls it down)
const MDOOR = [-1.05, -0.05];                                 // Mom in the doorway
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FTC = faceTo(T0, TRI);                                  // Tyler facing his stream camera
const FTJ = faceTo(T0, JN), FJT = faceTo(JN, T0), FJPT = faceTo(JP, T0);
const walk = (c, k = 1, sp = 10) => { const a = sin(c.T * sp) * 24 * k; return { legL: a, legR: -a, kneeL: Math.max(0, -a) * 0.9 + 6, kneeR: Math.max(0, a) * 0.9 + 6 }; };
const HIPS = { armL: [-6, 34, 0], elbowL: 95, armR: [-6, 34, 0], elbowR: 95 };
const CROSS = { armL: [62, -18, 0], elbowL: 105, armR: [58, -24, 0], elbowR: 110 };
// Tyler's hype: arms wide, slow and big (streamer energy without jitter); k 0..1
const HYPE = k => ({ armL: [lerp(10, 60, k), lerp(20, 55, k), 0], elbowL: lerp(30, 55, k), armR: [lerp(10, 60, k), lerp(20, 55, k), 0], elbowR: lerp(30, 55, k), torso: [-4 * k, 0, 0], head: [6 * k, 0, 0] });
const CHAIN = { armR: [62, -26, 0], elbowR: 112 };            // right hand lifts the chain to the camera
// Jade holding her phone up in front of her (filming forward), right hand
const FILM = { armR: [78, -8, 0], elbowR: 62, armL: [-4, 24, 0], elbowL: 22 };
const SELFIE = { armR: [70, 12, 0], elbowR: 30, armL: [-4, 24, 0], elbowL: 22 };

// ---- shared cameras
const streamCam = { pos: [0.52, 1.3, 0.74], look: [0.54, 1.16, -0.5], fov: 46, focus: 'tyler', dolly: [0, 0, -0.05], pov: true };      // Tyler's own phone = his stream
const LIVE_T = (extra = {}) => ({ style: 'live', text: '', at: 0, handle: '@tyler.gains', count: 3, ...extra });
const LIVE_J = (extra = {}) => ({ style: 'live', text: '', at: 0, handle: '@jade', count: 2140, ...extra });

// ---- props built in code (setup runs once)
export function setup(s) {
  const T = s.THREE;
  s.hideList = ['Cake', 'CakePlate', 'CakeStandFoot', 'BlanketLump', 'TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop', 'ToyBall'];

  // both kids use the town teen model: give each its own materials so their colours never bleed into each other
  for (const ch of [s.tyler, s.jade]) ch.group.traverse(o => { if (o.isMesh && o.material && o.name !== 'FaceDecal') o.material = o.material.clone(); });

  // ---- Jade: as in dec12 (long chestnut hair, headphones, lilac hoodie, no beanie)
  {
    const jg = s.jade.group; let hairMat = null;
    jg.traverse(o => { if (o.isMesh && o.material?.name === 'teen_hair') hairMat = o.material; if (o.isMesh && o.material?.name === 'teen_top') o.material.color.set('#9a7be0'); });
    if (hairMat) hairMat.color.set('#6b3a22');
    s.jadeHat = jg.getObjectByName('Hat');
    const head = s.jade.head, hair = (dims, pos, rot = [0, 0, 0]) => { const m = s.prim('box', dims, { color: '#6b3a22', rough: 0.7, parent: head, pos, rot }); if (hairMat) m.material = hairMat; return m; };
    hair([0.29, 0.34, 0.08], [0, 0.04, -0.12]); hair([0.055, 0.25, 0.09], [0.142, 0.06, 0.0], [0, 0, rad(4)]); hair([0.055, 0.25, 0.09], [-0.142, 0.06, 0.0], [0, 0, rad(-4)]);
    hair([0.24, 0.05, 0.05], [0, 0.215, 0.128], [rad(-12), 0, 0]);
  }
  // ---- Tyler: short dark hair, backwards black cap, black hoodie, no headphones; sunglasses + gold chain
  {
    const tg = s.tyler.group, gN = n => tg.getObjectByName(n);
    for (const n of ['Hat', 'Headphones']) { const o = gN(n); if (o) { o.visible = false; s['tyler' + n] = o; } }
    tg.traverse(o => { if (!o.isMesh || !o.material) return; const n = o.material.name;
      if (n === 'teen_hair') o.material.color.set('#2a1c14'); if (n === 'teen_top') o.material.color.set('#24242c'); if (n === 'teen_pants') o.material.color.set('#3b4a63'); if (n === 'teen_shoe') o.material.color.set('#f2f2f2'); });
    const head = s.tyler.head;
    const cap = s.tyCap = s.prim('group', [], { parent: head, pos: [0, 0.235, 0] });
    s.prim('sphere', [0.148], { color: '#18181e', rough: 0.55, parent: cap, pos: [0, -0.035, 0] }).scale.set(1, 0.42, 1);
    s.prim('box', [0.17, 0.012, 0.11], { color: '#18181e', rough: 0.55, parent: cap, pos: [0, -0.04, -0.16], rot: [rad(-10), 0, 0] });          // brim to the back
    s.prim('box', [0.05, 0.03, 0.006], { color: '#f2c94c', rough: 0.4, metal: 0.6, parent: cap, pos: [0, -0.01, 0.142] });                      // little gold logo plate (no brand)
    // sunglasses (two sets: the worn pair and the spare in his hoodie for the loop)
    const shades = (parent) => { const g = s.prim('group', [], { parent });
      for (const x of [-0.055, 0.055]) s.prim('box', [0.085, 0.05, 0.012], { color: '#0d0d12', rough: 0.12, metal: 0.4, parent: g, pos: [x, 0, 0] });
      s.prim('box', [0.03, 0.01, 0.01], { color: '#c9a227', rough: 0.3, metal: 0.8, parent: g, pos: [0, 0.012, 0] });
      for (const x of [-0.1, 0.1]) s.prim('box', [0.008, 0.01, 0.12], { color: '#c9a227', rough: 0.3, metal: 0.8, parent: g, pos: [x, 0.012, -0.06] });
      return g; };
    s.shades = shades(head); s.shades.position.set(0, 0.112, 0.156);
    s.rest.set(s.shades, { p: s.shades.position.clone(), q: s.shades.quaternion.clone(), s: s.shades.scale.clone(), v: true });
    s.shades2 = shades(s.scene); s.shades2.visible = false;
    // gold chain: a fat torus lying on the chest + a big round medallion; the price tag hangs from the medallion
    const torso = s.tyler.torso, gold = { color: '#e8b923', rough: 0.25, metal: 1.0 };
    const ch = s.chain = s.prim('group', [], { parent: torso, pos: [0, 0.16, 0.0] });
    const tor = new T.Mesh(new T.TorusGeometry(0.13, 0.014, 10, 40), new T.MeshStandardMaterial({ color: gold.color, roughness: gold.rough, metalness: 1 }));
    tor.rotation.x = rad(72); tor.position.set(0, -0.03, 0.04); tor.scale.set(1, 1.15, 1); tor.castShadow = true; ch.add(tor);
    s.medal = s.prim('cyl', [0.045, 0.045, 0.012], { ...gold, parent: ch, pos: [0, -0.115, 0.112], rot: [PI / 2, 0, 0] });
    s.medalLbl = s.label(s.medal, '$', { w: 0.07, h: 0.07, color: '#9a6f00', font: 'bold 700px "DejaVu Sans", sans-serif', px: 512 }); s.medalLbl.position.set(0, 0.0065, 0); s.medalLbl.rotation.set(-PI / 2, 0, 0);
    // price tag on a little string: front = price, back = plain card; hinge at the medallion's bottom
    const tag = s.tagPivot = s.prim('group', [], { parent: ch, pos: [0, -0.16, 0.122] });
    s.prim('cyl', [0.0015, 0.0015, 0.05], { color: '#f4f4f4', parent: tag, pos: [0, -0.025, 0] });
    s.prim('box', [0.085, 0.055, 0.003], { color: '#fbf6e9', rough: 0.8, parent: tag, pos: [0, -0.075, 0] });
    s.label(tag, '', { w: 0.082, h: 0.052, px: 512, color: '#111', draw: (c, cv) => {
      c.fillStyle = '#fbf6e9'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#d42a2a'; c.textAlign = 'center';
      c.font = 'bold 170px "DejaVu Sans", sans-serif'; c.fillText('$4.99', cv.width / 2, cv.height * 0.56); c.fillStyle = '#222'; c.font = 'bold 62px "DejaVu Sans", sans-serif'; c.fillText('PARTY SHOP', cv.width / 2, cv.height * 0.88);
    } }).position.set(0, -0.075, 0.0025);
    // his own handheld phone (the wallet): screen shows the crypto wallet
    const wallet = () => { const ph = s.prim('group', [], {});
    s.prim('box', [0.078, 0.158, 0.011], { color: '#111116', rough: 0.3, metal: 0.4, parent: ph });
    s.label(ph, '', { emissive: 0.6, w: 0.072, h: 0.15, px: 512, color: '#fff', draw: (c, cv) => {
      const W = cv.width, H = cv.height; c.fillStyle = '#0d1424'; c.fillRect(0, 0, W, H); c.textAlign = 'center';
      c.fillStyle = '#9fb3d9'; c.font = 'bold 40px "DejaVu Sans", sans-serif'; c.fillText('MY CRYPTO', W / 2, H * 0.12);
      c.fillStyle = '#ffffff'; c.font = 'bold 120px "DejaVu Sans", sans-serif'; c.fillText('$3.12', W / 2, H * 0.32);
      c.fillStyle = '#ff4d5e'; c.font = 'bold 46px "DejaVu Sans", sans-serif'; c.fillText('▼ 99.7%', W / 2, H * 0.41);
      c.strokeStyle = '#ff4d5e'; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath();                                                              // the chart: one long crash
      const pts = [[0.08, 0.5], [0.2, 0.47], [0.3, 0.52], [0.42, 0.58], [0.5, 0.56], [0.6, 0.7], [0.72, 0.74], [0.82, 0.86], [0.92, 0.9]];
      pts.forEach(([x, y], i) => i ? c.lineTo(x * W, y * H) : c.moveTo(x * W, y * H)); c.stroke();
    } }).position.set(0, 0, 0.0058); return ph; };
    s.tyPhone = wallet(); s.tyPhone2 = wallet(); s.tyPhone2.visible = false;      // the held one, and a free one for the close-up insert

    // ---- the stream rig: tripod with a phone (lens toward Tyler) + a ring light around it
    const rig = s.rig = s.prim('group', [], { pos: [TRI[0], 0, TRI[1]], rot: [0, rad(faceTo(TRI, T0)), 0] });
    for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI; s.prim('cyl', [0.007, 0.007, 1.1], { color: '#202024', rough: 0.4, metal: 0.5, parent: rig, pos: [sin(a) * 0.12, 0.54, cos(a) * 0.12], rot: [cos(a) * 0.22, 0, -sin(a) * 0.22] }); }
    s.prim('cyl', [0.01, 0.01, 0.22], { color: '#202024', rough: 0.4, metal: 0.5, parent: rig, pos: [0, 1.1, 0] });
    const ring = new T.Mesh(new T.TorusGeometry(0.17, 0.018, 12, 48), new T.MeshStandardMaterial({ color: '#fff6e8', emissive: '#fff1dc', emissiveIntensity: 1.0, roughness: 0.5 }));
    ring.position.set(0, 1.2, -0.01); rig.add(ring); s.ring = ring;
    s.prim('box', [0.074, 0.15, 0.01], { color: '#18181e', rough: 0.3, metal: 0.4, parent: rig, pos: [0, 1.2, 0.0] });
    s.ringLight = new T.PointLight('#fff2df', 0, 3.2, 1.6); s.ringLight.position.set(TRI[0], 1.25, TRI[1] - 0.08); s.scene.add(s.ringLight);

    // ---- the "penthouse" backdrop: a city skyline at night printed on a banner, on two posts; it hinges at the floor and falls forward
    const bd = s.backdrop = s.prim('group', [], { pos: [BD[0], 0, BD[1]] });
    for (const x of [-0.78, 0.78]) s.prim('cyl', [0.012, 0.012, 2.16], { color: '#c8c8cc', rough: 0.35, metal: 0.7, parent: bd, pos: [x, 1.08, 0] });
    const fall = s.bdFall = s.prim('group', [], { parent: bd, pos: [0, 0, 0.02] });
    s.label(fall, '', { w: 1.54, h: 1.56, px: 1024, color: '#fff', draw: (c, cv) => {
      const W = cv.width, H = cv.height, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1030'); g.addColorStop(0.65, '#3a2a6a'); g.addColorStop(1, '#e0845a');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      let sd = 11; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * r()})`; c.fillRect(r() * W, r() * H * 0.45, 3, 3); }
      c.fillStyle = '#fff8d8'; c.beginPath(); c.arc(W * 0.8, H * 0.16, 46, 0, 2 * PI); c.fill();
      for (let x = 0; x < W;) { const w = 50 + r() * 70, h = H * (0.25 + r() * 0.5); c.fillStyle = '#0a0d1c'; c.fillRect(x, H - h, w, h);
        for (let wy = H - h + 14; wy < H - 10; wy += 26) for (let wx = x + 8; wx < x + w - 10; wx += 18) if (r() < 0.55) { c.fillStyle = r() < 0.5 ? '#ffd27a' : '#ffe9b0'; c.fillRect(wx, wy, 9, 13); }
        x += w + 4; }
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 10, W, 10);
    } }).position.set(0, 1.3, 0);
    s.prim('cyl', [0.014, 0.014, 1.58], { color: '#c8c8cc', rough: 0.35, metal: 0.7, parent: fall, pos: [0, 2.09, 0], rot: [0, 0, PI / 2] });
    fall.position.y = 0.5; fall.children.forEach(o => o.position.y -= 0.5);                     // roller banner: it snaps down into its cassette at 0.5 m
    s.prim('box', [1.6, 0.07, 0.08], { color: '#d8d8dc', rough: 0.35, metal: 0.6, parent: bd, pos: [0, 0.47, 0.02] });
    // behind it: Mom's drying rack, full of laundry (the reveal)
    const lr = s.laundry = s.prim('group', [], { pos: [BD[0], 0, BD[1] - 0.16] });
    for (const x of [-0.5, 0.5]) { s.prim('cyl', [0.008, 0.008, 1.05], { color: '#e8e8ea', rough: 0.4, metal: 0.5, parent: lr, pos: [x, 0.5, 0.12], rot: [0.22, 0, 0] }); s.prim('cyl', [0.008, 0.008, 1.05], { color: '#e8e8ea', rough: 0.4, metal: 0.5, parent: lr, pos: [x, 0.5, -0.12], rot: [-0.22, 0, 0] }); }
    for (const y of [0.98, 0.8]) s.prim('cyl', [0.006, 0.006, 1.0], { color: '#e8e8ea', rough: 0.4, metal: 0.5, parent: lr, pos: [0, y, 0], rot: [0, 0, PI / 2] });
    const cloth = [['#7fb3ff', -0.36, 0.98, [0.16, 0.22]], ['#ff8fb1', -0.12, 0.98, [0.12, 0.1]], ['#ffe066', 0.1, 0.98, [0.06, 0.2]], ['#ffffff', 0.3, 0.98, [0.2, 0.26]], ['#9be29b', -0.25, 0.8, [0.06, 0.16]], ['#ff6b5b', 0.0, 0.8, [0.18, 0.14]], ['#c9a7ff', 0.24, 0.8, [0.06, 0.18]]];
    for (const [col, x, y, [w, h]] of cloth) s.prim('box', [w, h, 0.012], { color: col, rough: 0.9, parent: lr, pos: [x, y - h / 2, 0.01] });
    s.label(lr, '', { w: 0.2, h: 0.12, px: 512, draw: (c, cv) => { c.fillStyle = '#ffd1dc'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#e8467c'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(40 + (i % 3) * 170, 50 + Math.floor(i / 3) * 90, 26, 0, 2 * PI); c.fill(); } } }).position.set(-0.04, 0.6, 0.02);   // Mom's polka-dot... something
  }
  // ---- Jade's phone (filming); screen shows a tiny LIVE frame
  const jph = s.jPhone = s.prim('group', [], {});
  s.prim('box', [0.074, 0.15, 0.01], { color: '#24223a', rough: 0.35, metal: 0.3, parent: jph });
  s.prim('box', [0.07, 0.146, 0.002], { color: '#c9b6ff', rough: 0.5, parent: jph, pos: [0, 0, -0.0055] });
  s.label(jph, '', { w: 0.066, h: 0.14, px: 256, emissive: 0.8, draw: (c, cv) => { c.fillStyle = '#2a3550'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#ff2a4a'; c.fillRect(14, 16, 90, 40); c.fillStyle = '#fff'; c.font = 'bold 30px "DejaVu Sans", sans-serif'; c.fillText('LIVE', 22, 47); } }).position.set(0, 0, 0.0055);
}

// ---- per-frame state
const ORDER = ['hook', 'chat', 'chain', 'tag', 'getout', 'penthouse', 'other', 'laughing', 'wallet', 'gains', 'cents', 'oops', 'mom', 'busted', 'send', 'loop'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const POV = new Set(['hook', 'getout', 'laughing', 'gains', 'loop']);       // beats seen through Tyler's own stream camera (the rig itself is the camera)
export function base(s, c) {
  const i = I[c.id];
  for (const nm of s.hideList) { const o = s.obj(nm); if (o) o.visible = false; }
  if (s.jadeHat) s.jadeHat.visible = false; if (s.tylerHat) s.tylerHat.visible = false; if (s.tylerHeadphones) s.tylerHeadphones.visible = false;
  s.setClock('9:12');
  const lit = c.id === 'mom' || c.id === 'busted' || c.id === 'send'; s.setLights(lit ? 1 : 0); s.setDoor(c.id === 'mom' ? 1 : 0);
  s.ringLight.intensity = 0.55; s.ring.material.emissiveIntensity = 1.0; s.rig.visible = !POV.has(c.id);
  s.mom.group.visible = c.id === 'mom';
  s.jade.group.visible = c.id !== 'loop';
  // the backdrop stands until "penthouse", then lies on the floor
  const down = i > I.penthouse && c.id !== 'loop'; s.bdFall.scale.y = down ? 0.02 : 1;
  s.tagPivot.rotation.set(0, i > I.tag && c.id !== 'loop' ? 0 : PI, 0);     // tag shows its price once Jade flipped it
  s.shades.visible = true; s.shades.position.copy(s.rest.get(s.shades).p); s.shades.rotation.set(0, 0, 0);
  s.shades2.visible = false; s.tyPhone.visible = false; s.tyPhone2.visible = false; s.jPhone.visible = false;
}
const holdIn = (ch, g, hand, { x = 0, y = -0.24, z = 0.05, rx = -90, ry = 0, rz = 0, sc = 1.25 } = {}) => {
  ch.hold('h' + g.uuid, g, true, hand); g.visible = true; g.position.set(x, y, z); g.rotation.set(rad(rx), rad(ry), rad(rz)); g.scale.setScalar(sc / ch.scale); return g; };
// Jade filming with her phone (screen toward her, lens toward Tyler)
const jadeFilm = (s, P, f, extra = {}, face = { eyes: 'half', brows: 'raised', mouth: 'smirk' }) => {
  const j = s.jade.at(P[0], P[1], f).pose({ ...FILM, ...extra }).expr(face); holdIn(j, s.jPhone, 'R', { rx: -95, ry: 0 }); return j; };
const tylerStream = (s, c, pose, face, P = T0, f = FTC) => s.tyler.at(P[0], P[1], f).pose(pose).expr(face);
// the spare/removed sunglasses ride Tyler's right hand in world space (lenses facing the way his face does), never parented to the rig
function shadesInHand(s, k = 1) {
  const T = s.THREE, g = s.tyler.group; g.updateMatrixWorld(true);
  const hand = g.getObjectByName('RightHand'), p = hand.getWorldPosition(new T.Vector3()), q = s.tyler.head.getWorldQuaternion(new T.Quaternion());
  const fwd = new T.Vector3(0, 0, 1).applyQuaternion(q);
  s.shades2.visible = true; s.shades2.position.copy(p).addScaledVector(fwd, 0.06); s.shades2.quaternion.copy(q); s.shades2.scale.setScalar(s.tyler.scale * k);
}

export const beats = [
  // 1 ─ HOOK, through Tyler's own stream (LIVE · 3 viewers): shades at night, chain out, arms wide. Behind him, Jade peeks past the backdrop with her phone up.
  { id: 'hook', line: 'L01', music: 'sneak', pad: [0.0, 0.15], cuts: 1,
    shots: [{ ...streamCam, fov: 54, dolly: [0, 0, -0.03] }],
    cards: [LIVE_T({ chat: [{ at: 0.6, user: 'kev_22', text: 'first' }, { at: 2.0, user: 'm0m_lol', text: 'is that real gold??' }] })],
    sfx: [{ at: 'w:millionaires', name: 'kaching', gain: 0.35 }],
    act(s, c) {
      const k = easeInOut(seg(c.t, 0.0, 0.9)), flash = smooth(seg(c.t, c.w('ten') - 0.3, c.w('ten') + 0.2));
      tylerStream(s, c, { ...HYPE(lerp(k, 0.35, flash)), ...(flash > 0 ? { armL: [lerp(60, 62, flash), lerp(55, -26, flash), 0], elbowL: lerp(55, 112, flash) } : {}), head: [4, 0, 4 * flash] }, { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const up = smooth(seg(c.t, 0.4, 1.4));
      jadeFilm(s, JP, FJPT + 10, { armR: [lerp(10, 78, up), -8, 0], elbowR: lerp(20, 62, up), head: [0, 8, 0] }, { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.4, 0] });
    } },
  // 2 ─ Jade, to her own stream, whispering: "Chat, my brother's LIVE. Watch THIS."  (she films him; he keeps posing in soft focus behind)
  { id: 'chat', line: 'L02', pad: [0.05, 0.15], cuts: 1,
    shots: [{ on: 'jade', dist: 0.85, yaw: -18, pitch: 2, fov: 44 }],
    sfx: [{ at: 'w:this', name: 'tick', gain: 0.35 }],
    act(s, c) {
      const turn = smooth(seg(c.t, 0.0, 0.5));
      s.jade.at(JP[0], JP[1], FJPT - 50 + 6 * turn).pose({ ...SELFIE, head: [4, 10, 6] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.2, 0] });
      holdIn(s.jade, s.jPhone, 'R', { rx: -95, ry: 0 });
      tylerStream(s, c, HYPE(0.2 + 0.1 * sin(c.t * 1.4)), { eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 3 ─ Tyler lifts the chain into the light: "This chain? SOLID GOLD, baby."
  { id: 'chain', line: 'L03', music: 'sneak', pad: [0.05, 0.15], cuts: 1,
    shots: [{ on: 'tyler', dist: 0.95, yaw: 18, pitch: 0, fov: 42, dolly: [0, 0, -0.05] }],
    sfx: [{ at: 'w:gold', name: 'sparkle', gain: 0.45 }],
    act(s, c) {
      const lift = smooth(seg(c.t, 0.05, 0.6));
      tylerStream(s, c, { armL: [-6, 20, 0], elbowL: 25, armR: [lerp(10, 62, lift), lerp(20, -26, lift), 0], elbowR: lerp(30, 112, lift), head: [4, 0, 6 * smooth(seg(c.t, 1.2, 2.0))], torso: [-3, 0, 0] },
        { eyes: 'half', brows: 'raised', mouth: 'smirk' });
      s.jade.at(JN[0] - 0.25, JN[1] - 0.3, FJT).pose(FILM).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' }); holdIn(s.jade, s.jPhone, 'R', { rx: -95 });
    } },
  // 4 ─ Jade steps in beside him and flicks the tag over: "$4.99 PARTY SHOP".  "Aww, you left the PRICE TAG on!"
  { id: 'tag', line: 'L04', pad: [0.05, 0.2], cuts: 1,
    shots: [{ pos: [0.16, 1.2, 0.62], look: [0.42, 1.05, -0.38], fov: 50, focus: [0.5, 1.0, -0.36] }],
    sfx: [{ at: 'w:price', name: 'boing', gain: 0.35 }, { at: 'w:on', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const step = smooth(seg(c.t, 0.0, 0.7)), P = mix2([JN[0] - 0.25, JN[1] - 0.3], JN, step);
      const poke = smooth(seg(c.t, c.w('price') - 0.45, c.w('price') - 0.1)), flip = easeOut(seg(c.t, c.w('price') - 0.15, c.w('price') + 0.35));
      s.tagPivot.rotation.y = lerp(PI, 0, flip) + 0.12 * sin(c.t * 5) * flip * Math.exp(-(c.t - c.w('price')) * 2);
      s.jade.at(P[0], P[1], lerp(FJT, FJT, 1)).pose({ ...(step < 1 ? walk(c, 1 - step) : {}), armL: [lerp(-4, 58, poke), lerp(24, -4, poke), 0], elbowL: lerp(22, 30, poke), armR: [-4, 24, 0], elbowR: 22, head: [-4, 0, 6] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0.3, -0.2] });
      holdIn(s.jade, s.jPhone, 'R', { rx: -60 });
      const look = smooth(seg(c.t, c.w('price') - 0.1, c.w('price') + 0.7));
      tylerStream(s, c, { ...CHAIN, armR: [lerp(62, 20, look), lerp(-26, 10, look), 0], elbowR: lerp(112, 60, look), armL: [-6, 20, 0], elbowL: 25, head: [lerp(4, -22, look), 0, 0] },
        look > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'o', look: [0, -0.6] } : { eyes: 'half', brows: 'raised', mouth: 'smirk' }, T0, lerp(FTC, FTC - 10, look));
    } },
  // 5 ─ Back on his stream: Tyler covers the tag with one hand, keeps smiling for the camera, hisses sideways: "Jade! GET OUT of my stream!"
  { id: 'getout', line: 'L05', music: 'stop', pad: [0.05, 0.2], cuts: 1,
    shots: [streamCam],
    cards: [LIVE_T({ chat: [{ at: 0.3, user: 'kev_22', text: 'PARTY SHOP 💀' }, { at: 1.4, user: 'm0m_lol', text: '$4.99 lmaooo' }] })],
    sfx: [{ at: 0.0, name: 'scratch', gain: 0.45 }],
    act(s, c) {
      const lean = smooth(seg(c.t, 0.05, 0.4));
      tylerStream(s, c, { armR: [55, -30, 0], elbowR: 118, armL: [30, 40, 0], elbowL: 70, torso: [0, 0, -6 * lean], head: [0, lerp(0, 32, lean), 0] },
        { eyes: 'angry', brows: 'angry', mouth: 'teeth', look: [-0.6, 0] }, T0, FTC);
      s.jade.at(JN[0], JN[1], FJT - 30).pose({ ...FILM }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); holdIn(s.jade, s.jPhone, 'R', { rx: -95 });
    } },
  // 6 ─ Jade strolls behind him to the backdrop, grabs the bar and pulls: the "penthouse" topples forward -> Mom's drying rack full of laundry.
  //     "And here's his PENTHOUSE view!"
  { id: 'penthouse', line: 'L06', music: 'sneak', pad: [0.35, 0.6], cuts: 1,
    shots: [{ pos: [0.56, 1.25, 0.62], look: [0.42, 1.0, -0.8], fov: 60, focus: [0.45, 1.0, -0.85] }],
    sfx: [{ at: 'w:view', name: 'whoosh', gain: 0.5 }, { at: 'w:view+0.3', name: 'thud', gain: 0.6 }, { at: 'w:view+0.4', name: 'boing', gain: 0.25 }],
    act(s, c) {
      const go = smooth(seg(c.t, 0.0, 0.8)), P = mix2(JN, JB, go), pull = easeIn(seg(c.t, c.w('view') - 0.05, c.w('view') + 0.3));
      s.bdFall.scale.y = lerp(1, 0.02, pull);
      const tug = smooth(seg(c.t, c.w('view') - 0.4, c.w('view') - 0.05));
      s.jade.at(P[0], P[1], go < 1 ? faceTo(JN, JB) : lerp(faceTo(JN, JB), 40, smooth(seg(c.t, 0.8, 1.1)))).pose({ ...(go > 0 && go < 1 ? walk(c, 1) : {}),
        armL: [lerp(-4, 120, tug) - 70 * pull, 10, 0], elbowL: lerp(20, 10, tug), armR: [-4, 24, 0], elbowR: 22, head: [6 * tug, -10, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      holdIn(s.jade, s.jPhone, 'R', { rx: -60 });
      const turn = easeInOut(seg(c.t, c.w('view') + 0.3, c.w('view') + 1.25));
      tylerStream(s, c, { ...HYPE(0.25), head: [0, 0, 0], torso: [0, -20 * turn, 0] }, turn > 0.3 ? { eyes: 'shock', brows: 'worried', mouth: 'o' } : { eyes: 'half', brows: 'worried', mouth: 'flat' }, T0, lerp(FTC, FTC + 125, turn));
    } },
  // 7 ─ Tyler, sweating, laughs it off to his camera: "Heh. That's my... OTHER penthouse."
  { id: 'other', line: 'L07', pad: [0.05, 0.2], cuts: 1,
    shots: [{ on: 'tyler', dist: 0.85, yaw: -12, pitch: 2, fov: 42, dolly: [0, 0, -0.04] }],
    sfx: [{ at: 'w:other', name: 'squeak', gain: 0.3 }],
    act(s, c) {
      const back = smooth(seg(c.t, 0.0, 0.5));
      tylerStream(s, c, { armR: [165, 25, 0], elbowR: 120, armL: [-6, 22, 0], elbowL: 25, head: [4, 6 * back, -6] }, { eyes: 'happy', brows: 'worried', mouth: 'teeth', sweat: true }, T0, FTC);
      s.jade.at(JB[0], JB[1], 40).pose({ ...HIPS }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 8 ─ [REHOOK] his viewer count explodes 3 -> 4,812, laughing faces pour up the screen: Jade's stream found his. "Wait... why is my chat LAUGHING?"
  { id: 'laughing', line: 'L08', music: 'stop', pad: [0.2, 0.3], cuts: 1,
    shots: [{ ...streamCam, dolly: [0, -0.01, -0.08] }],
    cards: [LIVE_T({ count: { from: 3, to: 4812, at: 0.25, dur: 1.4 }, flood: { at: 0.4, dur: 2.4 },
      chat: [{ at: 0.5, user: 'jadefan01', text: 'jade sent us 😂', color: '#c9b6ff' }, { at: 1.3, user: 'xo_lily', text: 'OTHER penthouse 💀', color: '#7fe0ff' }, { at: 2.1, user: 'kev_22', text: 'bro is broke' }] })],
    sfx: [{ at: 0.3, name: 'blip', gain: 0.4 }, { at: 0.6, name: 'blip', gain: 0.35 }, { at: 0.9, name: 'blip', gain: 0.35 }, { at: 'w:laughing', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const lean = smooth(seg(c.t, 0.3, 1.2));
      tylerStream(s, c, { armL: [-6, 20, 0], elbowL: 25, armR: [lerp(-6, 40, lean), 10, 0], elbowR: lerp(25, 120, lean), torso: [10 * lean, 0, 0], head: [lerp(0, -8, lean), 0, 8 * lean] },
        { eyes: 'wide', brows: 'worried', mouth: 'o', look: [0, -0.2] });
    } },
  // 9 ─ Jade, arms crossed with her phone, sweet as poison: "Show them your crypto WALLET, big shot."
  { id: 'wallet', line: 'L09', music: 'sneak', pad: [0.05, 0.2], cuts: 1,
    shots: [{ pos: [0.88, 1.32, 0.12], look: [0.03, 1.12, -0.35], fov: 42, focus: 'jade' }],
    sfx: [{ at: 'w:wallet', name: 'ding', gain: 0.3 }],
    act(s, c) {
      const P = [JN[0] - 0.05, JN[1] - 0.05];
      s.jade.at(P[0], P[1], faceTo(P, T0) + 12).pose({ armL: [-6, 34, 0], elbowL: 95, armR: [30, 10, 0], elbowR: 60, head: [-4, 0, 8 * smooth(seg(c.t, 0.8, 1.6))] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      holdIn(s.jade, s.jPhone, 'R', { rx: -60 });
      tylerStream(s, c, { ...HIPS }, { eyes: 'half', brows: 'neutral', mouth: 'flat', sweat: true }, T0, FTJ);
    } },
  // 10 ─ Pride wins: Tyler whips out his phone and shoves the screen at his stream camera: "Gladly! Look at these GAINS!"
  { id: 'gains', line: 'L10', pad: [0.05, 0.2], cuts: 1,
    shots: [{ ...streamCam, fov: 56 }],
    cards: [LIVE_T({ count: 4812, chat: [{ at: 0.6, user: 'xo_lily', text: 'show us 👀', color: '#7fe0ff' }] })],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.45 }, { at: 'w:gains', name: 'kaching', gain: 0.35 }],
    act(s, c) {
      const out = smooth(seg(c.t, 0.15, 0.8)), push = smooth(seg(c.t, c.w('look') - 0.2, c.w('gains') + 0.2));
      const t = tylerStream(s, c, { armL: [-6, 22, 0], elbowL: 25, armR: [lerp(30, 84 + 6 * push, out), lerp(10, -26, out), 0], elbowR: lerp(110, 16 - 10 * push, out), torso: [6 * push, 0, 0], head: [4, 0, 0] },
        { eyes: 'happy', brows: 'raised', mouth: 'grin' }, T0, lerp(FTJ, FTC, smooth(seg(c.t, 0, 0.5))));
      holdIn(t, s.tyPhone, 'R', { rx: c.t < c.w('gains') - 0.2 ? lerp(-60, -150, out) : lerp(-150, 90, smooth(seg(c.t, c.w('gains') - 0.2, c.w('gains') + 0.4))), ry: 0, y: -0.27, z: 0.02 });
    } },
  // 11 ─ close on his phone screen: MY CRYPTO $3.12, ▼ 99.7 %, one long crash. Jade (off): "Three dollars... and TWELVE CENTS."
  { id: 'cents', line: 'L11', music: 'stop', pad: [0.15, 0.25], cuts: 1,
    shots: [{ pos: [0.64, 1.12, 0.52], look: [0.6, 1.05, 0.02], fov: 30, focus: [0.6, 1.05, 0.02], dolly: [0, 0, -0.05] }],
    sfx: [{ at: 'w:cents', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const t = tylerStream(s, c, { armL: [-6, 22, 0], elbowL: 25, armR: [88, -6, 0], elbowR: 4, torso: [6, 0, 0], head: [4, 0, 0] }, { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      t.held['h' + s.tyPhone.uuid] && (s.tyPhone.visible = false);
      const ph = s.tyPhone2; ph.visible = true; ph.position.set(0.6, 1.05 + 0.006 * sin(c.t * 2), 0.02); ph.rotation.set(rad(-6), rad(8), rad(-4)); ph.scale.setScalar(1.25);
      s.jade.at(JN[0] - 0.05, JN[1] - 0.05, faceTo(JN, T0)).pose(CROSS).expr({ eyes: 'half', brows: 'raised', mouth: 'flat' });
    } },
  // 12 ─ his grin melts; the shades slide down his nose. "...Oops."
  { id: 'oops', line: 'L12', pad: [0.6, 0.45], cuts: 1,
    shots: [{ on: 'tyler', dist: 0.75, yaw: 6, pitch: 0, fov: 40, dolly: [0, 0, -0.05] }],
    sfx: [{ at: 0.05, name: 'tick', gain: 0.4 }],
    act(s, c) {
      const melt = smooth(seg(c.t, 0.2, 0.7)), slide = easeInOut(seg(c.t, 0.45, 1.1));
      s.shades.position.y = s.rest.get(s.shades).p.y - 0.035 * slide; s.shades.position.z = s.rest.get(s.shades).p.z + 0.008 * slide;
      const t = tylerStream(s, c, { armL: [-6, 22, 0], elbowL: 25, armR: [lerp(84, 40, melt), lerp(-26, -6, melt), 0], elbowR: lerp(6, 70, melt), head: [lerp(4, -6, melt), 0, 0], auto: { blink: false } },
        melt < 0.4 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'wide', brows: 'worried', mouth: 'teeth', look: [0.2, 0] });
      holdIn(t, s.tyPhone, 'R', { rx: lerp(90, 30, melt), y: -0.27, z: 0.02 });
    } },
  // 13 ─ light on, door open: Mom, hands on hips: "Tyler! The RENTAL shop called." -> cut: Tyler slowly takes off the shades: "They want the SUNGLASSES back!"
  { id: 'mom', line: 'L13', music: 'stop', pad: [0.25, 0.3], cutAt: ['w:they-0.1'],
    shots: [{ on: 'mom', dist: 1.25, yaw: -35, pitch: 2, fov: 46 }, { on: 'tyler', dist: 0.95, yaw: 26, pitch: 2, fov: 42 }],
    sfx: [{ at: 0.02, name: 'click', gain: 0.8 }, { at: 0.05, name: 'creak', gain: 0.4 }, { at: 'w:sunglasses', name: 'sting', gain: 0.4 }],
    act(s, c) {
      s.mom.at(MDOOR[0], MDOOR[1], 55).pose({ ...HIPS, head: [-6, 30, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'frown' });
      const up = smooth(seg(c.t, c.w('sunglasses') - 0.55, c.w('sunglasses') - 0.05)), down = smooth(seg(c.t, c.w('sunglasses') + 0.05, c.w('back') + 0.35));
      const t = tylerStream(s, c, { armL: [-6, 22, 0], elbowL: 25, armR: [lerp(lerp(-6, 96, up), 58, down), lerp(lerp(14, -38, up), -8, down), 0], elbowR: lerp(lerp(20, 124, up), 80, down), head: [lerp(-8, -2, up) - 6 * down, 0, 0], torso: [6, 0, 0] },
        { eyes: 'sad', brows: 'sad', mouth: 'frown' }, T0, faceTo(T0, MDOOR) * 0.6);
      if (c.t > c.w('sunglasses')) { s.shades.visible = false; shadesInHand(s); }
      s.jade.at(JN[0] - 0.05, JN[1] - 0.05, faceTo(JN, MDOOR)).pose({ armL: [62, -18, 0], elbowL: 105, armR: [58, -24, 0], elbowR: 110 }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      holdIn(s.jade, s.jPhone, 'R', { rx: -10, y: -0.2 });
    } },
  // 14 ─ Jade flips her phone to selfie, giggling, through HER stream (LIVE · 9,7xx): "BUSTED."
  { id: 'busted', line: 'L14', music: 'comedy', pad: [0.05, 0.1], cuts: 1,
    shots: [{ on: 'jade', dist: 0.62, yaw: 0, pitch: 4, fov: 50, dolly: [0, 0, 0] }],
    cards: [LIVE_J({ count: { from: 9480, to: 9763, at: 0, dur: 1.8 } })],
    sfx: [{ at: 'w:busted', name: 'kaching', gain: 0.4 }],
    act(s, c) {
      const P = [JN[0] - 0.05, JN[1] - 0.05];
      s.jade.at(P[0], P[1], faceTo(P, [P[0] - 0.2, 1.5])).pose({ armL: [-4, 24, 0], elbowL: 22, armR: [78, 6, 0], elbowR: 18, head: [4, 0, 6 * sin(c.t * 3)], lift: Math.abs(sin(c.t * 7)) * 0.012 * sat(1 - c.t) })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      tylerStream(s, c, { armL: [-6, 22, 0], elbowL: 25, armR: [-6, 22, 0], elbowR: 25, head: [-12, 0, 0], torso: [8, 0, 0] }, { eyes: 'sad', brows: 'sad', mouth: 'frown' }, T0, FTJ);
      s.shades.visible = false;
    } },
  // 15 ─ ENDING B: to us, through her stream: "Send this to your brother who's 'into crypto'."  + "Follow for more!" on screen
  { id: 'send', line: 'L15', music: 'finale', pad: [0.05, 0.6], cuts: 1,
    shots: [{ on: 'jade', dist: 0.62, yaw: 0, pitch: 4, fov: 50, dolly: [0, 0, -0.03] }],
    cards: [LIVE_J({ count: 9763 }), { style: 'label', text: 'Follow for more!', at: -1.6, y: 25, size: 64 }],
    sfx: [{ at: 'w:crypto', name: 'sparkle', gain: 0.35 }],
    act(s, c) {
      const P = [JN[0] - 0.05, JN[1] - 0.05];
      s.jade.at(P[0], P[1], faceTo(P, [P[0] - 0.2, 1.5])).pose({ armL: [-4, 24, 0], elbowL: 22, armR: [78, 6, 0], elbowR: 18, head: [2, 0, 5 * sin(c.t * 2)] })
        .expr({ eyes: c.t > c.w('crypto') ? 'half' : 'happy', brows: 'raised', mouth: c.t > c.w('crypto') ? 'smirk' : 'grin', look: [0, 0] });
      tylerStream(s, c, { armL: [-6, 22, 0], elbowL: 25, armR: [-6, 22, 0], elbowR: 25, head: [-12, 0, 0], torso: [8, 0, 0] }, { eyes: 'sad', brows: 'sad', mouth: 'frown' }, T0, FTJ);
      s.shades.visible = false;
    } },
  // 16 ─ LOOP: lights off again, Mom gone, backdrop back up. Tyler pulls a SECOND pair of shades from his hoodie, slides them on, ring light, arms wide -> frame 1.
  { id: 'loop', dur: 1.8, music: 'stop', cuts: 1,
    shots: [{ ...streamCam, fov: 50 }],
    cards: [LIVE_T({ count: 3 })],
    sfx: [{ at: 0.15, name: 'whoosh', gain: 0.4 }, { at: 1.0, name: 'click', gain: 0.4 }],
    act(s, c) {
      const pull = smooth(seg(c.t, 0.1, 0.6)), on = smooth(seg(c.t, 0.6, 1.1)), wide = easeInOut(seg(c.t, 1.15, 1.8));
      const H = HYPE(0), R0 = { armR: [lerp(40, 160, on), lerp(10, 18, on), 0], elbowR: lerp(110, 130, on) };
      const t = tylerStream(s, c, { ...H, armL: [lerp(-6, H.armL[0], wide), lerp(22, H.armL[1], wide), 0], elbowL: lerp(25, H.elbowL, wide), armR: [lerp(R0.armR[0], H.armR[0], wide), lerp(R0.armR[1], H.armR[1], wide), 0], elbowR: lerp(R0.elbowR, H.elbowR, wide), head: [lerp(-4 + 8 * on, H.head[0], wide), 0, 0] },
        { eyes: wide > 0 ? 'happy' : 'half', brows: 'raised', mouth: wide > 0 ? 'grin' : 'smirk' });
      s.shades.visible = on >= 1;
      if (on < 1) shadesInHand(s);
    } },
];
