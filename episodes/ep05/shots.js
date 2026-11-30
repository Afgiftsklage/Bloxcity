// EP05 — "NEVER play video games at 3 AM"  (EP01/EP04 recipe: toy characters, the cozy room at night, ~60 s, Mom catches them)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, vt, w('word') -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x.
// New set dressing (code-built in setup): a TV on a low stand facing the couch, a game console, three controllers, socks for Dottie.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const BEAN = [1.6, -1.8], BY = 0.5 - 0.30 + 0.03;              // Bean on the right couch cushion
const DOT = [0.96, -1.74], DY = 0.5 - 0.30 * 1.12 + 0.03;      // Dottie (under the blanket) on the left cushion
const LUMP = [0.96, 0.82, -1.85];
const SOCKS = [0.96, 0.5, -1.45];
const TV = [1.28, 0, 0.18], SCREEN = [1.28, 0.8, 0.14];
const CLOCK = [-0.92, 0.57, -2.0];
const DOOR = [-1.8, 1.05];
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const along = (pts, u) => {          // position + heading along a polyline
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = sat(u) * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  return { p: mix2(pts[i], pts[i + 1], L[i] ? d / L[i] : 0), h: faceTo(pts[i], pts[i + 1]) };
};
const sin = Math.sin, PI = Math.PI;
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const TO_DOOR = -58;                                            // head yaw (deg) for a kid on the couch looking at the door

// ---- shared camera setups
const beanCU = (yaw = -8, dist = 0.95, pitch = 3) => ({ on: 'bean', dist, yaw, pitch });
const tvOTS = { pos: [1.86, 1.22, -2.12], look: [1.22, 0.78, 0.15], fov: 40, focus: SCREEN };       // over Bean's shoulder onto the screen
const screenCU = { pos: [1.28, 0.86, -1.3], look: [1.28, 0.8, 0.15], fov: 54, focus: SCREEN };
const twoShot = { pos: [0.22, 1.22, -0.12], look: [1.2, 0.92, -1.82], fov: 48 };
const lumpCU = { pos: [0.5, 1.02, -0.5], look: [0.98, 0.74, -1.72], fov: 36, focus: LUMP };
const socksCU = { pos: [0.6, 0.78, -0.82], look: [0.98, 0.56, -1.46], fov: 38, focus: SOCKS };
const dotCU = (yaw = 16, dist = 0.92, pitch = 3) => ({ on: 'dottie', dist, yaw, pitch });

// ---- the TV game (an original 8-bit platformer drawn on a canvas every frame)
function drawGame(c, W, H, g) {
  const t = g.t;
  if (g.mode === 'off') { c.fillStyle = '#050608'; c.fillRect(0, 0, W, H); return; }
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#3f8cff'); sky.addColorStop(1, '#a8dcff'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const scroll = g.mode === 'title' ? t * 40 : t * 150;
  c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const x = ((i * 190 - scroll * 0.3) % (W + 160) + W + 160) % (W + 160) - 80; c.fillRect(x, 40 + (i % 2) * 34, 90, 22); c.fillRect(x + 18, 28 + (i % 2) * 34, 50, 16); }
  c.fillStyle = '#58c26a'; for (let i = 0; i < 5; i++) { const x = ((i * 170 - scroll * 0.55) % (W + 200) + W + 200) % (W + 200) - 100; c.beginPath(); c.arc(x, H - 70, 90, PI, 0); c.fill(); }
  const gy = H - 64, tile = 32;                                   // ground tiles
  for (let x = -((scroll % tile) + tile); x < W + tile; x += tile) { c.fillStyle = '#9b5a2a'; c.fillRect(x, gy, tile - 2, 64); c.fillStyle = '#4fd05a'; c.fillRect(x, gy, tile - 2, 10); }
  const hero = (x, color, ph, size = 34) => {                     // a little block hero with eyes, hopping
    const y = gy - size - Math.abs(sin(t * 5 + ph)) * (g.mode === 'final' ? 110 : 60);
    c.fillStyle = color; c.fillRect(x, y, size, size); c.fillStyle = '#fff'; c.fillRect(x + size * 0.5, y + size * 0.25, size * 0.22, size * 0.28); c.fillRect(x + size * 0.76, y + size * 0.25, size * 0.18, size * 0.28);
    c.fillStyle = '#111'; c.fillRect(x + size * 0.6, y + size * 0.33, size * 0.1, size * 0.14); c.fillRect(x + size * 0.82, y + size * 0.33, size * 0.08, size * 0.14);
  };
  if (g.mode !== 'title') {
    c.fillStyle = '#ffd23a'; for (let i = 0; i < 8; i++) { const x = ((i * 95 - scroll) % (W + 100) + W + 100) % (W + 100) - 50; c.beginPath(); c.arc(x, gy - 120 - (i % 3) * 22, 11, 0, 2 * PI); c.fill(); }
    if (g.mode === 'final' || g.mode === 'win') { c.fillStyle = '#7a2bd6'; const bx = W - 170, by = gy - 150 + sin(t * 3) * 10; c.fillRect(bx, by, 130, 150); c.fillStyle = '#fff'; c.fillRect(bx + 22, by + 34, 30, 30); c.fillRect(bx + 78, by + 34, 30, 30); c.fillStyle = '#e8203a'; c.fillRect(bx + 30, by + 96, 70, 16); }
    hero(150, '#2f7bff', 0);
    if (g.p2) hero(90, '#ff5fb4', 1.4);
    if (g.p3) hero(30, '#9b59ff', 2.6, 44);
    c.font = 'bold 30px "DejaVu Sans Mono", monospace'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = '#fff';
    c.fillText('P1 ' + String(Math.floor(t * 37) % 10000).padStart(4, '0'), 18, 14); if (g.p2) c.fillText('P2 ' + String(Math.floor(t * 41 + 300) % 10000).padStart(4, '0'), W - 200, 14);
  }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const banner = (txt, col, y = H * 0.42, size = 50) => { const s = 1 + 0.05 * sin(t * 10); c.save(); c.translate(W / 2, y); c.scale(s, s); c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(-W * 0.46, -size * 0.85, W * 0.92, size * 1.7);
    c.font = `bold ${size}px "DejaVu Sans", sans-serif`; c.lineWidth = 8; c.strokeStyle = '#000'; c.strokeText(txt, 0, 4); c.fillStyle = col; c.fillText(txt, 0, 4); c.restore(); };
  if (g.mode === 'title') {
    c.font = 'bold 92px "DejaVu Sans", sans-serif'; c.lineWidth = 12; c.strokeStyle = '#1b1b4a'; c.strokeText('BLOCK JUMP', W / 2, H * 0.36); c.fillStyle = '#ffd23a'; c.fillText('BLOCK JUMP', W / 2, H * 0.36);
    if (Math.floor(t * 3) % 2 === 0) { c.font = 'bold 34px "DejaVu Sans Mono", monospace'; c.fillStyle = '#fff'; c.fillText('PRESS START', W / 2, H * 0.6); }
  }
  if (g.vol != null) {                                            // volume overlay
    c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(W * 0.12, H * 0.72, W * 0.76, 54); c.font = 'bold 30px "DejaVu Sans Mono", monospace'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText('VOL', W * 0.15, H * 0.72 + 28);
    const n = Math.round(g.vol * 20); for (let i = 0; i < 20; i++) { c.fillStyle = i < n ? (i > 14 ? '#ff4040' : '#5dff7a') : '#333'; c.fillRect(W * 0.27 + i * 21, H * 0.72 + 12, 16, 30); }
    c.textAlign = 'center';
  }
  if (g.banner === 'p2') { banner('PLAYER 2', '#ff7cc5', H * 0.33, 84); banner('HAS JOINED!', '#ffffff', H * 0.6, 60); }
  if (g.banner === 'p3') { banner('PLAYER 3', '#c39bff', H * 0.33, 84); banner('HAS JOINED!', '#ffffff', H * 0.6, 60); }
  if (g.banner === 'final') banner('FINAL LEVEL', '#ffd23a', H * 0.2, 44);
  if (g.mode === 'win') {
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#ff5fb4', '#ffd23a', '#5dff7a', '#3fa0ff'][i % 4]; c.fillRect((i * 97 + t * 30 * (i % 3 + 1)) % W, (i * 53 + t * 160) % H, 10, 14); }
    banner('YOU WIN!', '#ffd23a', H * 0.4, 80);
  }
}

// ---- props built in code (setup runs once)
export function setup(s) {
  // TV on a low stand, facing the couch (group rotated so its local +z points at the couch)
  const tv = s.tvG = s.prim('group', [], { pos: TV, rot: [0, PI, 0] });
  s.prim('box', [1.34, 0.4, 0.38], { color: '#6b4a35', rough: 0.55, parent: tv, pos: [0, 0.2, 0] });
  s.prim('box', [1.36, 0.025, 0.4], { color: '#5a3d2b', rough: 0.5, parent: tv, pos: [0, 0.41, 0] });
  s.prim('box', [0.3, 0.035, 0.2], { color: '#2a2a33', rough: 0.4, parent: tv, pos: [0.4, 0.44, 0.04] });                     // console
  s.prim('box', [0.05, 0.01, 0.005], { color: '#2bff9a', emissive: '#2bff9a', ei: 2, parent: tv, pos: [0.4, 0.445, 0.142], cast: false });
  s.prim('box', [0.36, 0.03, 0.2], { color: '#1d1d22', rough: 0.4, parent: tv, pos: [0, 0.44, 0] });                         // TV foot
  s.prim('box', [0.06, 0.12, 0.05], { color: '#1d1d22', rough: 0.4, parent: tv, pos: [0, 0.5, 0] });
  s.prim('box', [1.06, 0.63, 0.06], { color: '#141418', rough: 0.35, metal: 0.2, parent: tv, pos: [0, 0.8, 0] });
  s.tvScreen = s.label(tv, [''], { w: 0.98, h: 0.555, bg: '#050608', px: 640, emissive: 0 });
  s.tvScreen.position.set(0, 0.8, 0.0315); s.tvScreen.material.roughness = 0.25;
  s.tvCv = s.tvScreen.material.map.image; s.tvCtx = s.tvCv.getContext('2d');
  s.tvGlow = s.addLight('spot', { color: '#8db8ff', angle: 1.05, penumbra: 1, distance: 7, parent: tv, pos: [0, 0.8, 0.12], target: [0, 0.6, 3] });
  // controllers: body + grips + buttons + a status light
  const pad = (parent, pos, led) => {
    const g = s.prim('group', [], { parent, pos });
    s.prim('box', [0.13, 0.03, 0.06], { color: '#2b2f3a', rough: 0.4, parent: g });
    for (const x of [-0.055, 0.055]) s.prim('box', [0.045, 0.032, 0.075], { color: '#2b2f3a', rough: 0.4, parent: g, pos: [x, -0.004, 0.022], rot: [0, x > 0 ? -0.25 : 0.25, 0] });
    [['#ff4a4a', 0.04, -0.01], ['#4ad1ff', 0.055, 0.004], ['#ffd23a', 0.025, 0.004]].forEach(([col, x, z]) => s.prim('box', [0.012, 0.01, 0.012], { color: col, emissive: col, ei: 0.4, parent: g, pos: [x, 0.018, z], cast: false }));
    s.prim('box', [0.026, 0.012, 0.026], { color: '#111', parent: g, pos: [-0.035, 0.018, 0], cast: false });
    s.prim('box', [0.02, 0.006, 0.006], { color: led, emissive: led, ei: 3, parent: g, pos: [0, 0.016, -0.03], cast: false });
    return g;
  };
  s.pad = { hidden: pad(s.scene, [1.94, 0.565, -1.98], '#4ad1ff'), bean: pad(s.scene, [0, 0, 0], '#4ad1ff'), lump: pad(s.scene, [0.96, 0.7, -1.4], '#ff5fb4'), dottie: pad(s.scene, [0, 0, 0], '#ff5fb4'), mom: pad(s.scene, [0, 0, 0], '#b388ff') };
  for (const k of ['bean', 'dottie', 'mom']) s.scene.remove(s.pad[k]);
  // fuzzy pink socks on Dottie's feet
  for (const leg of [s.dottie.legL, s.dottie.legR]) leg.traverse(o => { if (o.isMesh && /Shoe/.test(o.name + (o.parent?.name || ''))) { o.material = o.material.clone(); o.material.color.set('#ff7fc0'); o.material.roughness = 1; o.material.map = null; } });
  // split Dottie's meshes so only her legs show while she hides under the blanket
  s.dotLegs = new Set(); for (const leg of [s.dottie.legL, s.dottie.legR]) leg.traverse(o => { if (o.isMesh) s.dotLegs.add(o); });
  s.dotRest = []; s.dottie.group.traverse(o => { if (o.isMesh && !s.dotLegs.has(o)) s.dotRest.push(o); });
  // snacks on the table
  s.prim('cyl', [0.12, 0.08, 0.075], { color: '#e8564f', rough: 0.45, pos: [0.36, 0.45, -0.66] });
  for (let i = 0; i < 9; i++) s.prim('box', [0.04, 0.008, 0.035], { color: '#f6c24a', rough: 0.7, pos: [0.36 + Math.cos(i * 2.4) * 0.06, 0.492 + (i % 3) * 0.006, -0.66 + Math.sin(i * 2.4) * 0.06], rot: [0.3 * i, i, 0.2 * i] });
}

// hold a controller in both hands at chest height; f = arm forward angle (deg)
function padHands(ch, pad, f = 52, mash = 0, T = 0, k = 1) {
  const j = mash ? sin(T * 31) * 5 * mash : 0;
  ch.pose({ armL: [f + j, -16, 0], armR: [f - j, -16, 0] }).hold('pad', pad, true, 'R');
  pad.position.set(0.105, -0.27, 0.05); pad.rotation.set(rad(f - j), 0, 0); pad.scale.setScalar(k);
  return ch;
}

// state that depends on how far the story is (pure function of the beat index, so frames can render in any order)
const ORDER = ['hook', 'grab', 'clock', 'tvon', 'loud', 'play', 'joined', 'two', 'nice', 'turn', 'holding', 'ghost', 'socks', 'reveal', 'warming', 'allnight', 'deal', 'dealyes', 'jump', 'won', 'p3', 'lights', 'mom', 'scream', 'outro'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  s.obj('Cake').visible = false;
  s.setClock(i > I.clock || (i === I.clock && c.t > 0.72) ? '3:00' : '2:59');
  // blanket ghost: lump on the left cushion until the reveal
  const hiding = i < I.reveal || (i === I.reveal && c.t < 0.45);
  s.obj('BlanketLump').visible = hiding; s.obj('BlanketPile').visible = false;
  s.obj('LumpEyes').visible = i >= I.nice && i <= I.socks;
  s.pad.lump.visible = hiding && i >= I.joined;
  s.pad.hidden.visible = i < I.grab || (i === I.grab && c.t < c.w('got'));
  s.dottie.group.visible = true; s.dottie.at(DOT[0], DOT[1], 0, DY).sit();
  for (const m of s.dotRest) m.visible = !hiding;
  if (!hiding) dottieSeat(s);
  s.mom.hide();
  if (i > I.lights) { s.setLights(1); s.setDoor(1); }
  // the TV
  const g = { mode: 'off', t: c.T };
  if (i === I.tvon && c.t >= 0.3) g.mode = 'title';
  if (i === I.loud) { g.mode = 'title'; g.vol = 1 - smooth(seg(c.t, 0.3, c.dur - 0.4)) * 0.85; }
  if (i >= I.play) g.mode = 'game';
  if (i === I.joined && c.t > 0.25) g.banner = 'p2';
  if (i > I.joined || (i === I.joined && c.t > 0.25)) g.p2 = true;
  if (i === I.jump) { g.mode = 'final'; g.banner = c.t < 0.9 ? 'final' : null; }
  if (i === I.won) g.mode = 'win';
  if (i >= I.p3 && i < I.outro) { g.mode = 'game'; g.p3 = c.id !== 'p3' || c.t > 0.3; g.banner = g.p3 ? 'p3' : null; g.t = I.p3 === i ? c.T : 0; }
  if (i === I.outro) { g.mode = 'game'; g.p2 = false; g.p3 = true; }
  tvShow(s, g);
}
function tvShow(s, g) {
  const key = g.mode + g.banner + g.p2 + g.p3 + (g.vol ?? '') + Math.round(g.t * 30);
  if (key !== s.tvKey) { s.tvKey = key; drawGame(s.tvCtx, s.tvCv.width, s.tvCv.height, g); s.tvScreen.material.map.needsUpdate = true; }
  const on = g.mode !== 'off';
  s.tvScreen.material.emissiveIntensity = on ? 1.25 : 0;
  s.tvGlow.intensity = on ? (g.mode === 'title' ? 7 : 6 + 1.6 * sin(g.t * 7.3) * sin(g.t * 2.9)) * (s.lit ? 0.4 : 1) : 0;
}
function dottieSeat(s) {
  return s.dottie.at(DOT[0], DOT[1], 8, DY).sit();
}
function beanSeat(s, p = {}) {
  return s.bean.at(BEAN[0], BEAN[1], p.facing ?? -6, BY).sit().pose({ torso: [p.lean ?? 0, p.twist ?? 0, p.side ?? 0], head: p.head ?? [0, 0, 0], lift: p.lift ?? 0 });
}
const lumpTalk = (s, c, amp = 1) => {                  // the blanket "ghost" wobbles with its voice
  const l = c.level('ghost'), o = s.obj('BlanketLump');
  o.scale.set(1 + 0.05 * l * amp, 1 + 0.14 * l * amp, 1 + 0.05 * l * amp);
  o.rotation.z = sin(c.T * 9) * 0.05 * l * amp; o.rotation.x = sin(c.T * 7) * 0.04 * l * amp;
  s.pad.lump.position.y += 0.012 * l * amp * sin(c.T * 20);
};
function momAtDoor(s) {
  s.mom.group.visible = true;
  return s.mom.at(DOOR[0], DOOR[1], 128).hold('pad', s.pad.mom, true, 'R');
}

export const beats = [
  // 1 ─ HOOK: Bean on the couch in the dark, whispering to camera
  { id: 'hook', line: 'L01', music: 'sneak',
    shots: [beanCU(-4, 0.98, 2), { on: 'bean', dist: 1.3, yaw: -32, pitch: 8 }, beanCU(10, 0.66, -2)],
    sfx: [{ at: 'w:no', name: 'pop', gain: 0.5 }, { at: 'w:3', name: 'shimmer', gain: 0.6 }],
    act(s, c) {
      const no = c.w('no'), so = c.w('so'), k = seg(c.t, so - 0.1, so + 0.3), wag = c.t > no && c.t < no + 0.9 ? sin((c.t - no) * 22) * 14 : 0;
      beanSeat(s, { lean: 8, head: [4, sin(c.t * 2.2) * 8 * (1 - k), 6 * k] })
        .pose({ armR: [lerp(lerp(10, 120, seg(c.t, no - 0.3, no)), 20, k) + wag, lerp(10, -18, seg(c.t, no - 0.3, no)) * (1 - k), 0], armL: [lerp(0, 40, k), lerp(12, 48, k), 0] })
        .expr({ eyes: k > 0.5 ? 'half' : 'open', brows: k > 0.5 ? 'raised' : 'worried', mouth: k > 0.5 ? 'smirk' : 'whisper', look: [0, 0], blush: 0.3 });
    } },
  // 2 ─ the controller under the throw pillow; volume down
  { id: 'grab', line: 'L02',
    shots: [{ on: 'bean', dist: 0.9, yaw: 30, pitch: 10 }, beanCU(-14, 0.92, 3)],
    sfx: [{ at: 'w:controller', name: 'whoosh', gain: 0.4 }, { at: 'w:got', name: 'pop', gain: 0.6 }, { at: 'w:volume', name: 'click', gain: 0.5 }, { at: 'w:down', name: 'click', gain: 0.5 }],
    act(s, c) {
      const got = c.w('got'), vol = c.w('volume'), lift = sin(seg(c.t, 0.05, got + 0.35) * PI), has = c.t >= got;
      const pl = s.obj('ThrowPillow'); pl.rotation.x -= 0.6 * lift; pl.position.y += 0.08 * lift; pl.position.z += 0.05 * lift;
      const b = beanSeat(s, { twist: has ? lerp(-34, 0, seg(c.t, got, got + 0.4)) : -34 * seg(c.t, 0, 0.3), head: [has ? 4 : -10, has ? 0 : -24, 0], lean: has ? 0 : 10 });
      if (!has) b.pose({ armR: [60, 14, 0], armL: [0, 12, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'whisper', look: [-0.4, -0.3] });
      else {
        const aim = easeOut(seg(c.t, vol - 0.3, vol)), press = c.t > vol ? Math.abs(sin((c.t - vol) * 16)) : 0;
        padHands(b, s.pad.bean, lerp(48, 78, aim), press * 0.6, c.T).expr({ eyes: aim > 0.5 ? 'squint' : 'happy', brows: aim > 0.5 ? 'angry' : 'raised', mouth: 'smirk', look: [0, 0.2 * aim] });
      }
    } },
  // 3 ─ the clock turns 3:00
  { id: 'clock', dur: 1.4, focus: CLOCK,
    shots: [{ pos: [-0.74, 0.68, -0.95], look: [-0.92, 0.58, -2.0], fov: 32, dolly: [-0.02, -0.01, -0.14] }],
    sfx: [{ at: 0.05, name: 'tick' }, { at: 0.4, name: 'tick' }, { at: 0.72, name: 'ding' }],
    act(s, c) {
      padHands(beanSeat(s), s.pad.bean, 50).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      const k = seg(c.t, 0.72, 0.95), pop = 1 + 0.16 * sin(k * PI); s.obj('ClockFace').scale.set(pop, pop, 1);
    } },
  // 4 ─ the TV blasts on at full volume
  { id: 'tvon', dur: 1.3, music: 'stop', focus: 'bean',
    shots: [{ on: 'bean', dist: 1.0, yaw: -6, pitch: 2, shake: 0.7 }],
    sfx: [{ at: 0.28, name: 'click', gain: 0.6 }, { at: 0.3, name: 'jingle', gain: 0.85 }, { at: 0.3, name: 'boom', gain: 0.4 }],
    act(s, c) {
      const on = c.t >= 0.3, k = seg(c.t, 0.3, 0.45);
      padHands(beanSeat(s, { lean: lerp(0, -22, backOut(k)), head: [lerp(0, 10, k), 0, 0], lift: 0.06 * sin(k * PI) }), s.pad.bean, lerp(50, 70, k))
        .pose({ squash: 1 - 0.08 * sin(k * PI), auto: { blink: !on } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'scream', sweat: true } : { eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 5 ─ "Shh shh shh! Too loud, too LOUD!"  (mashing the volume button, the bar drains)
  { id: 'loud', line: 'L03',
    shots: [beanCU(-10, 0.85, 3), tvOTS],
    sfx: [0.1, 0.32, 0.54, 0.76, 0.98, 1.2, 1.42, 1.64, 1.86, 2.08].map(at => ({ at, name: 'click', gain: 0.45 })),
    act(s, c) {
      padHands(beanSeat(s, { lean: 10 + sin(c.t * 9) * 4, head: [-2, sin(c.t * 7) * 10, 0] }), s.pad.bean, 74, 1, c.T)
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, 0.15] });
    } },
  // 6 ─ playing, happily
  { id: 'play', dur: 1.5, music: 'sneak',
    shots: [tvOTS, beanCU(6, 0.8, 1)],
    sfx: [{ at: 0.2, name: 'blip' }, { at: 0.6, name: 'blip', gain: 0.8 }, { at: 1.1, name: 'blip' }],
    act(s, c) {
      padHands(beanSeat(s, { lean: 12, side: sin(c.t * 5) * 6, head: [0, 0, sin(c.t * 5) * 8] }), s.pad.bean, 56, 0.8, c.T)
        .expr({ eyes: 'squint', brows: 'raised', mouth: 'grin', look: [0, 0.1], blush: 0.4 });
    } },
  // 7 ─ PLAYER 2 HAS JOINED!
  { id: 'joined', dur: 1.5, focus: SCREEN,
    shots: [{ ...screenCU, dolly: [0, 0, 0.12] }],
    sfx: [{ at: 0.25, name: 'blip', gain: 1 }, { at: 0.36, name: 'sparkle', gain: 0.7 }],
    act(s, c) { padHands(beanSeat(s, { lean: 12 }), s.pad.bean, 56).expr({ eyes: 'squint', brows: 'raised', mouth: 'grin' }); } },
  // 8 ─ "Player two? But… I'm the only one here."
  { id: 'two', line: 'L04',
    shots: [beanCU(-6, 0.9, 3), twoShot],
    sfx: [{ at: 'w:but', name: 'slide', gain: 0.35 }],
    act(s, c) {
      const b2 = c.w('but'), look = c.t > b2 ? sin((c.t - b2) * 4) * 26 : 0;
      padHands(beanSeat(s, { head: [4, look, 8] }), s.pad.bean, 50)
        .expr({ eyes: c.t < b2 ? 'wide' : 'open', brows: c.t < b2 ? 'raised' : 'worried', mouth: c.t < b2 ? 'o' : 'flat', look: [look / 40, 0] });
    } },
  // 9 ─ the blanket speaks: "Nice… move… player ONE."
  { id: 'nice', line: 'L05', speaker: 'ghost', focus: LUMP, music: 'spooky',
    shots: [lumpCU, { on: 'bean', dist: 0.92, yaw: -18, pitch: 2, focus: 'bean' }, { ...lumpCU, pos: [0.62, 0.86, -0.75], fov: 32 }],
    sfx: [{ at: 0.02, name: 'sting', gain: 0.6 }, { at: 0.08, name: 'rumble', gain: 0.6 }],
    act(s, c) {
      lumpTalk(s, c, 1.3);
      padHands(beanSeat(s, { side: tremble(c, 0.4) }), s.pad.bean, 50).pose({ auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0.6, 0] });
      const k = backOut(seg(c.t, 0.05, 0.3)); s.obj('LumpEyes').scale.set(1, 1, Math.max(0.001, k));
    } },
  // 10 ─ Bean slowly turns… the blanket is holding a controller
  { id: 'turn', dur: 1.3, focus: LUMP,
    shots: [{ pos: [1.22, 1.12, -0.2], look: 'bean', fov: 52, dolly: [-0.06, 0, -0.06], focus: 'bean' }],
    sfx: [{ at: 0.1, name: 'creak', gain: 0.5 }, { at: 0.95, name: 'sting', gain: 0.5 }],
    act(s, c) {
      const k = easeInOut(seg(c.t, 0.05, 0.9));
      padHands(beanSeat(s, { head: [0, 62 * k, 0], twist: 14 * k }), s.pad.bean, 50).pose({ auto: { blink: false } })
        .expr({ eyes: k > 0.9 ? 'shock' : 'wide', brows: 'worried', mouth: k > 0.9 ? 'o' : 'flat', sweat: true });
      s.pad.lump.rotation.z = sin(c.T * 14) * 0.05 * seg(c.t, 0.9, 1);
    } },
  // 11 ─ "Why is the blanket holding a CONTROLLER?"
  { id: 'holding', line: 'L06',
    shots: [{ on: 'bean', dist: 0.95, yaw: 30, pitch: 3 }, { pos: [0.72, 0.92, -0.9], look: [0.96, 0.72, -1.45], fov: 34, focus: [0.96, 0.7, -1.4] }],
    sfx: [{ at: 'w:controller', name: 'boing', gain: 0.5 }],
    act(s, c) {
      padHands(beanSeat(s, { head: [0, 62, 0], twist: 14, side: tremble(c, 0.5) }), s.pad.bean, 66).pose({ auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0.4, -0.2] });
      s.pad.lump.position.y += 0.01 * sin(c.T * 6);
    } },
  // 12 ─ "I am the GAME GHOST… give me all your snacks."
  { id: 'ghost', line: 'L07', speaker: 'ghost', focus: LUMP,
    shots: [{ ...lumpCU, pos: [0.56, 0.8, -0.62], fov: 34 }, { on: 'bean', dist: 0.88, yaw: 24, pitch: 1, focus: 'bean' }, twoShot],
    sfx: [{ at: 'w:ghost', name: 'rumble', gain: 0.6 }, { at: 'w:snacks', name: 'chomp', gain: 0.5 }],
    act(s, c) {
      lumpTalk(s, c, 1.4);
      const g = c.w('give'), cower = seg(c.t, g - 0.2, g + 0.2);
      padHands(beanSeat(s, { head: [lerp(0, 10, cower), 50, 0], lean: -10 * cower, twist: 10, side: tremble(c, 0.6) }), s.pad.bean, lerp(66, 100, cower)).pose({ auto: { blink: false } })
        .expr({ eyes: 'wince', brows: 'worried', mouth: 'wobble', sweat: true });
    } },
  // 13 ─ "Wait… why does the ghost wear DOTTIE'S fuzzy socks?"
  { id: 'socks', line: 'L08',
    shots: [{ on: 'bean', dist: 0.92, yaw: 26, pitch: 4 }, socksCU, { on: 'bean', dist: 0.75, yaw: 8, pitch: 2 }],
    sfx: [{ at: 'w:dotties', name: 'pop', gain: 0.5 }, { at: 'w:socks', name: 'squeak', gain: 0.6 }],
    act(s, c) {
      const d = c.w('dotties'), k = easeOut(seg(c.t, 0, 0.4)), down = seg(c.t, d - 0.6, d - 0.2);
      padHands(beanSeat(s, { head: [lerp(0, -22, down), lerp(50, 44, k), 0], twist: 14 }), s.pad.bean, 48)
        .expr({ eyes: down > 0.5 ? 'squint' : 'half', brows: 'skeptic', mouth: 'flat', look: [0.3, -0.4 * down] });
      s.dottie.legL.rotation.z += sin(c.T * 9) * 0.05 * seg(c.t, d, d + 0.2); s.dottie.legR.rotation.z -= sin(c.T * 9) * 0.05 * seg(c.t, d, d + 0.2);
    } },
  // 14 ─ the blanket flies off: Dottie
  { id: 'reveal', dur: 1.3, inFrame: [],
    shots: [{ ...twoShot, dolly: [0.08, 0, -0.1], focus: 'dottie' }],
    sfx: [{ at: 0.3, name: 'whoosh' }, { at: 0.45, name: 'pop' }, { at: 0.6, name: 'wah', gain: 0.8 }],
    act(s, c) {
      const off = c.t >= 0.45, yank = seg(c.t, 0.2, 0.45);
      padHands(beanSeat(s, { head: [-6, 44, 0], twist: 14 }), s.pad.bean, 48).expr(off ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : { eyes: 'squint', brows: 'skeptic', mouth: 'flat' });
      const lump = s.obj('BlanketLump');
      if (!off) { lump.scale.set(1 + 0.2 * yank, 1 + 0.25 * yank, 1 + 0.1 * yank); lump.position.y += 0.1 * yank; }
      else {
        const k = seg(c.t, 0.45, 0.8), pile = s.obj('BlanketPile'); pile.visible = true;
        pile.position.set(lerp(0.96, 0.45, easeOut(k)), 0.06 + sin(k * PI) * 0.35, lerp(-1.8, -1.6, easeOut(k))); pile.rotation.set(0, 0.6, (1 - k) * 2.5); pile.scale.setScalar(0.8);
        padHands(dottieSeat(s), s.pad.dottie, 56).pose({ squash: 1 - 0.1 * sin(seg(c.t, 0.45, 0.75) * PI), head: [6, -10, 0], auto: { blink: false } })
          .expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
      }
    } },
  // 15 ─ "Uh… hi! I was just… warming up the controller?"
  { id: 'warming', line: 'L09', music: 'comedy',
    shots: [dotCU(16, 0.95, 4), { on: 'bean', dist: 0.92, yaw: 30, pitch: 3 }, dotCU(26, 0.82, -2)],
    sfx: [{ at: 'w:hi', name: 'plink', note: 2 }, { at: 'w:controller', name: 'squeak' }],
    act(s, c) {
      const hi = c.w('hi'), wm = c.w('warming'), wave = c.t > hi && c.t < hi + 0.8 ? sin((c.t - hi) * 24) * 16 : 0, w1 = seg(c.t, hi - 0.1, hi + 0.1) * (1 - seg(c.t, hi + 0.8, hi + 1)), rub = c.t > wm ? sin((c.t - wm) * 26) * 10 : 0;
      const d = padHands(dottieSeat(s), s.pad.dottie, 56 + rub);
      if (w1 > 0) d.pose({ armL: [20 * w1, 96 * w1 + wave + 10, 0] });
      d.pose({ head: [2, 0, c.t < hi ? -8 : 8], torso: [0, 0, c.t < hi ? -3 : 3] })
        .expr({ eyes: c.t < hi ? 'wide' : 'open', brows: c.t > wm ? 'worried' : 'raised', mouth: 'teeth', sweat: true, blush: 0.4, look: [c.t < hi ? sin(c.t * 9) * 0.8 : 0.4, 0] });
      padHands(beanSeat(s, { head: [0, 44, 0], twist: 14 }), s.pad.bean, 48).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.5, 0] });
    } },
  // 16 ─ "DOTTIE! You've been playing ALL NIGHT!"
  { id: 'allnight', line: 'L10',
    shots: [{ ...beanCU(24, 0.9, 3), shake: 0.4 }, dotCU(30, 0.8, 3)],
    sfx: [{ at: 'w:night', name: 'thud' }, { at: 'w:night', name: 'sting', gain: 0.5 }],
    act(s, c) {
      const y = c.w('youve'), pt = seg(c.t, y - 0.1, y + 0.15);
      beanSeat(s, { head: [4, 40, 0], twist: 18, lean: 10 * pt, lift: 0.05 * sin(seg(c.t, 0, 0.25) * PI) }).hold('pad', s.pad.bean, true, 'R')
        .pose({ armR: [50, -16, 0], armL: [lerp(30, 84, pt), lerp(10, 40, pt), 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: c.t < y ? 'scream' : 'frown', look: [0.5, 0] });
      s.pad.bean.position.set(0.0, -0.27, 0.05); s.pad.bean.rotation.set(rad(50), 0, 0);
      padHands(dottieSeat(s), s.pad.dottie, 70).pose({ squash: 0.95, head: [-8, 0, 0] }).expr({ eyes: 'wince', brows: 'worried', mouth: 'teeth' });
    } },
  // 17 ─ "Shh! You can be player one… if you don't tell Mom."
  { id: 'deal', line: 'L11',
    shots: [dotCU(18, 0.9, 3), twoShot, dotCU(28, 0.85, 6)],
    sfx: [{ at: 'w:one', name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const m = c.w('if'), sh = 1 - seg(c.t, 0.6, 0.8), offer = smooth(seg(c.t, 0.9, 1.3)), lean = seg(c.t, m - 0.2, m + 0.2);
      const d = dottieSeat(s).hold('pad', s.pad.dottie, true, 'R').pose({ torso: [12 * sh + 6 * lean, -10 * lean, 0], head: [4, 14 * lean, -6 * sh],
        armL: [lerp(120, 40, 1 - sh), -34 * sh + 30 * offer, 0], armR: [lerp(40, 70, offer), lerp(-10, 30, offer), 0] });
      s.pad.dottie.position.set(0, -0.27, 0.05); s.pad.dottie.rotation.set(rad(lerp(40, 70, offer)), 0, 0);
      d.expr({ eyes: sh > 0.5 ? 'wide' : 'half', brows: sh > 0.5 ? 'worried' : 'raised', mouth: sh > 0.5 ? 'whisper' : 'smirk', look: [0.5, 0] });
      padHands(beanSeat(s, { head: [0, 44, 6 * offer], twist: 14 }), s.pad.bean, 48).expr(offer > 0.5 ? { eyes: 'open', brows: 'raised', mouth: 'smirk', look: [0.5, 0] } : { eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.5, 0] });
    } },
  // 18 ─ "Deal!"
  { id: 'dealyes', line: 'L12', pad: [0.08, 0.35],
    shots: [beanCU(16, 0.82, 2)],
    sfx: [{ at: 0.1, name: 'kaching', gain: 0.6 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0, 0.25));
      beanSeat(s, { head: [6, 20, 0], twist: 8, lift: 0.04 * sin(seg(c.t, 0, 0.3) * PI) }).hold('pad', s.pad.bean, true, 'R').pose({ armR: [50, -16, 0], armL: [lerp(30, 150, k), 20, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
      s.pad.bean.position.set(0.0, -0.27, 0.05); s.pad.bean.rotation.set(rad(50), 0, 0);
      padHands(dottieSeat(s), s.pad.dottie, 56).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    } },
  // 19 ─ final level: "Jump… jump… JUMP!"
  { id: 'jump', line: 'L13',
    shots: [tvOTS, twoShot, beanCU(-4, 0.8, 2)],
    sfx: [{ at: 'w:jump', name: 'blip' }, { at: 0.95, name: 'blip' }, { at: 1.85, name: 'blip', gain: 1 }],
    act(s, c) {
      const jumps = [c.w('jump', 0), c.w('jump', 1), c.w('jump', 2)], jk = Math.max(...jumps.map(j => sin(seg(c.t, j - 0.05, j + 0.3) * PI)));
      padHands(beanSeat(s, { lean: 14, lift: 0.05 * jk, side: sin(c.t * 6) * 8, head: [4 + 10 * jk, 0, 0] }), s.pad.bean, 56 + 30 * jk, 1, c.T)
        .expr({ eyes: 'squint', brows: 'angry', mouth: jk > 0.4 ? 'scream' : 'teeth', look: [0, 0.1] });
      padHands(dottieSeat(s).pose({ torso: [14, 0, -sin(c.t * 6) * 8], head: [4, 0, 0] }), s.pad.dottie, 56 + 20 * jk, 1, c.T + 1)
        .expr({ eyes: 'squint', brows: 'angry', mouth: 'teeth', look: [0, 0.1] });
    } },
  // 20 ─ "WE WON!"
  { id: 'won', line: 'L14', pad: [0.08, 0.35],
    shots: [twoShot],
    sfx: [{ at: 0.05, name: 'jingle', gain: 0.55 }, { at: 0.1, name: 'sparkle', gain: 0.8 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0.05, 0.35)), hop = Math.abs(sin(c.t * 9)) * 0.05 * seg(c.t, 0.05, 0.3);
      beanSeat(s, { lift: hop, head: [12 * k, 10, 0] }).hold('pad', s.pad.bean, true, 'R').pose({ armR: [lerp(50, 165, k), 20, 0], armL: [lerp(50, 160, k), 30, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.7 });
      s.pad.bean.position.set(0.0, -0.27, 0.05);
      dottieSeat(s).hold('pad', s.pad.dottie, true, 'R').pose({ armR: [lerp(56, 170, k), 20, 0], armL: [lerp(56, 170, k), 20, 0], lift: hop, head: [12 * k, -8, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.pad.dottie.position.set(0.0, -0.27, 0.05);
    } },
  // 21 ─ …PLAYER 3 HAS JOINED!
  { id: 'p3', dur: 1.5, music: 'stop', focus: SCREEN,
    shots: [{ ...screenCU, dolly: [0, 0, 0.14] }],
    sfx: [{ at: 0.3, name: 'blip' }, { at: 0.42, name: 'sting', gain: 0.6 }],
    act(s, c) {
      beanSeat(s, { head: [12, 10, 0] }).hold('pad', s.pad.bean, true, 'R').pose({ armR: [165, 20, 0], armL: [160, 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.pad.bean.position.set(0.0, -0.27, 0.05);
      dottieSeat(s).hold('pad', s.pad.dottie, true, 'R').pose({ armR: [170, 20, 0], armL: [170, 20, 0], head: [12, -8, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.pad.dottie.position.set(0.0, -0.27, 0.05);
    } },
  // 22 ─ click. Ceiling light on, door open. Two heads turn.
  { id: 'lights', dur: 1.3, inFrame: [],
    shots: [{ ...twoShot, dolly: [0.05, 0, 0.08], focus: 'dottie' }],
    sfx: [{ at: 0.3, name: 'click' }, { at: 0.32, name: 'scratch' }],
    act(s, c) {
      const on = c.t >= 0.3, turn = easeOut(seg(c.t, 0.45, 0.8)); s.setLights(on ? 1 : 0); s.setDoor(on ? 1 : 0);
      beanSeat(s, { head: [0, TO_DOOR * turn, 0] }).hold('pad', s.pad.bean, true, 'R').pose({ armR: [165, 20, 0], armL: [160, 30, 0], auto: { blink: !on, idle: on ? 0 : 1 } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', look: [-0.8, 0] } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.pad.bean.position.set(0.0, -0.27, 0.05);
      dottieSeat(s).hold('pad', s.pad.dottie, true, 'R').pose({ armR: [170, 20, 0], armL: [170, 20, 0], head: [0, (TO_DOOR + 12) * turn, 0], auto: { blink: !on, idle: on ? 0 : 1 } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', look: [-0.8, 0] } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
      s.pad.dottie.position.set(0.0, -0.27, 0.05);
      if (on) momAtDoor(s).pose({ armR: [50, -10, 0], armL: [58, -42, 0], head: [-4, 0, 6] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk' }), padM(s, 50);
    } },
  // 23 ─ Mom in the doorway with a third controller: "Player three… has joined."
  { id: 'mom', line: 'L15',
    shots: [{ pos: [-0.95, 0.6, -0.4], look: [-1.8, 1.15, 1.03], fov: 40, dolly: [0.06, 0, 0.1], focus: 'mom' }, { on: 'mom', dist: 1.15, yaw: -18, pitch: -4 }],
    sfx: [{ at: 'w:joined', name: 'blip', gain: 0.9 }, { at: 'w:joined', name: 'boom', gain: 0.8 }],
    act(s, c) {
      const jn = c.w('joined'), k = seg(c.t, jn - 0.1, jn + 0.15), wig = c.t > jn ? sin((c.t - jn) * 18) * 8 * (1 - seg(c.t, jn + 0.6, jn + 0.9)) : 0;
      momAtDoor(s).pose({ armR: [lerp(50, 82, k) + wig, -10, 0], armL: [58, -42, 0], torso: [6 * k, 0, 0], head: [-6 - 4 * k, 0, 8] })
        .expr({ eyes: k > 0.5 ? 'half' : 'half', brows: k > 0.5 ? 'raised' : 'skeptic', mouth: k > 0.5 ? 'grin' : 'smirk' });
      padM(s, lerp(50, 82, k) + wig);
      beanSeat(s, { head: [0, TO_DOOR, 0], side: tremble(c, 0.4) }).hold('pad', s.pad.bean, true, 'R').pose({ armR: [165, 20, 0], armL: [160, 30, 0], auto: { blink: false, idle: 0 } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.8, 0], sweat: true });
      s.pad.bean.position.set(0.0, -0.27, 0.05);
      dottieSeat(s).hold('pad', s.pad.dottie, true, 'R').pose({ armR: [170, 20, 0], armL: [170, 20, 0], head: [0, TO_DOOR + 12, 0], torso: [0, 0, tremble(c, 0.4)], auto: { blink: false, idle: 0 } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [-0.8, 0], sweat: true });
      s.pad.dottie.position.set(0.0, -0.27, 0.05);
    } },
  // 24 ─ AAAH! RUN!
  { id: 'scream', line: 'L16', also: [{ line: 'L17', at: 0.12 }], inFrame: [], music: 'panic',
    shots: [{ pos: [0.5, 1.3, -0.1], look: [1.25, 0.88, -1.8], fov: 52, shake: 1, focus: 'bean', dolly: [0, 0, 0] }, { pos: [-0.4, 1.3, 1.6], look: 'bean', track: true, fov: 46, focus: 'bean', dolly: [0, 0, 0] }],
    sfx: [{ at: 0.95, name: 'boing', gain: 0.7 }, { at: 1.1, name: 'whoosh' }, { at: 1.35, name: 'whoosh', gain: 0.8 }],
    act(s, c) {
      const run = seg(c.t, 0.95, c.dur), step = c.t * 10 * PI, flail = sin(c.t * 30) * 25, jump = seg(c.t, 0.95, 1.3);
      const bp = along([BEAN, [1.75, -1.15], [0.95, -0.2], [-0.3, 0.9]], easeInOut(run));
      s.bean.at(bp.p[0], bp.p[1], run > 0 ? bp.h : -6, lerp(BY, 0, sat(jump) ** 2) + sin(jump * PI) * 0.22).hold('pad', s.pad.bean, c.t < 1.0, 'R')
        .pose({ legL: run > 0.02 ? sin(step) * 48 : 88, legR: run > 0.02 ? -sin(step) * 48 : 88, armL: [168 + flail, 14, 0], armR: [168 - flail, 14, 0], torso: [run * 14, 0, 0], lift: run > 0.1 ? Math.abs(sin(step)) * 0.05 : 0, auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      s.pad.bean.position.set(0.0, -0.27, 0.05);
      const drun = seg(c.t, 0.85, c.dur), dp = along([DOT, [0.75, -1.25], [-0.45, -1.2], [-1.0, 0.1]], easeInOut(drun));
      s.dottie.at(dp.p[0], dp.p[1], drun > 0 ? dp.h : 8, drun > 0 ? lerp(DY, 0, sat(drun * 4)) : DY).hold('pad', s.pad.dottie, c.t < 0.9, 'R')
        .pose({ armL: [168 - flail, 14, 0], armR: [168 + flail, 14, 0], legL: drun > 0.05 ? sin(step) * 48 : 88, legR: drun > 0.05 ? -sin(step) * 48 : 88, lift: drun > 0.05 ? Math.abs(sin(step)) * 0.05 : sin(sat(c.t / 0.4) * PI) * 0.16, head: [10, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      s.pad.dottie.position.set(0.0, -0.27, 0.05);
    } },
  // 25 ─ button: Mom drops onto the couch, game on. "Finally… my turn."
  { id: 'outro', line: 'L18', focus: 'mom', inFrame: ['mom'], music: 'button', pad: [0.25, 0.45],
    shots: [{ on: 'mom', dist: 1.35, yaw: 4, pitch: 2, up: -0.2 }, tvOTS],
    sfx: [{ at: 0.08, name: 'thud', gain: 0.7 }, { at: 'w:turn', name: 'blip' }, { at: -0.4, name: 'jingle', gain: 0.4 }],
    act(s, c) {
      const sit = easeOut(seg(c.t, 0, 0.25)), tn = c.w('turn'), go = seg(c.t, tn - 0.1, tn + 0.1);
      s.bean.hide(); s.dottie.hide();
      s.mom.group.visible = true;
      s.mom.at(1.28, -1.86, 0, lerp(0.25, 0.5 - 0.30 * 1.65 + 0.03, sit)).sit().hold('pad', s.pad.mom, true, 'R');
      padHands(s.mom, s.pad.mom, 52, go, c.T, 0.62).pose({ torso: [8, 0, sin(c.t * 5) * 4 * go], head: [2, 0, 6 * (1 - go)] })
        .expr(go > 0.5 ? { eyes: 'squint', brows: 'angry', mouth: 'grin', look: [0, 0.1] } : { eyes: 'half', brows: 'raised', mouth: 'smirk', look: [0.3, 0.2] });
      s.pad.mom.position.set(0.075, -0.27, 0.04);
    } },
];
function padM(s, f) { s.pad.mom.position.set(0, -0.27, 0.04); s.pad.mom.rotation.set(rad(f), 0, 0); s.pad.mom.scale.setScalar(0.62); }
