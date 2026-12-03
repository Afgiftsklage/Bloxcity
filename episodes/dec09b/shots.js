// dec09b — "When your sister buys a MILLION gems on Mom's phone"  (dec02c recipe: toy family, the cozy room at night, ~45 s; NO tree: non-holiday)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Lights off, Dottie's face lit by Mom's phone: she spams BUY in a gem shop (a MILLION gems). Mom's footsteps: Dottie shoves the phone into
// Bean's hands. Mom: "WHO just spent ALL my money?!" Fake tears, "I don't even KNOW how to play", Bean gets a week without screens.
// Trap: Mom reads the phone, "Whoever did this beat the DRAGON boss. NOBODY beats the dragon boss." Dottie: "I DID! FIRST try!" ...oops.
// Dottie gets a month. Mom walks out with the phone, Dottie tiptoes after it, the light clicks off -> loops to frame 1 (dark room, phone glow).
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const DL = [-0.42, -0.85], BR = [0.4, -0.8];                 // Dottie left, Bean right
const M1 = [-1.5, 1.05];                                     // Mom in the doorway
const MM = [-0.98, -0.4];                                    // Mom next to Dottie
const MX = [-1.2, 0.2];                                    // Mom on her way out (loop)
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const FD = 30, FB = -34;
const FM = faceTo(MM, [0, -0.8]);
const FM1 = faceTo(M1, [0, -0.8]);
const walk = (c, k = 1, sp = 11) => { const a = sin(c.T * sp) * 26 * k; return { legL: a, legR: -a }; };
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const PHONE_ARMS = { armL: [62, -6, 0], armR: [62, -6, 0] };     // both hands forward, holding the phone in front of the chest

// ---- shared camera setups
const twoCam = { pos: [0.0, 1.02, 1.55], look: [0.0, 0.6, -0.85], fov: 56, focus: 'dottie' };
const dotCam = { on: 'dottie', dist: 0.86, yaw: -20, pitch: 0, fov: 44 };
const beanCam = { on: 'bean', dist: 0.86, yaw: 22, pitch: 0, fov: 44 };
const momCam = { on: 'mom', dist: 1.15, yaw: -38, pitch: 4, fov: 46 };
const threeCam = { pos: [0.9, 1.3, 1.45], look: [-0.45, 0.8, -0.6], fov: 60, focus: 'dottie' };
const dotCU = { ...dotCam, dist: 0.66, yaw: -12, pitch: 2 };
const doorCam = { on: 'mom', dist: 1.25, yaw: -10, pitch: -10, fov: 46, up: 0.02 };
const roomWide = { pos: [0.95, 1.35, 1.6], look: [-0.7, 0.75, -0.2], fov: 62, focus: 'mom' };
const loopCam = { pos: [0.3, 1.2, 2.0], look: [-0.79, 0.8, -0.14], fov: 62, focus: 'dottie' };
const momWalk = { on: 'mom', dist: 1.7, yaw: -25, pitch: -2, fov: 50, track: true };
// phone inserts: a full-frame phone floating in clear air mid-room, camera straight on (the room behind is soft)
const INS = [0.3, 1.25, 0.5];
const insertCam = { pos: [INS[0], INS[1] - 0.01, INS[2] + 0.31], look: [INS[0], INS[1] - 0.03, INS[2]], fov: 40, focus: INS, dolly: [0, 0, -0.03] };
const qf = x => Math.round(x * 30) / 30;

// ---- the phone (held in front of whoever has it; its screen faces the holder) and its four screens
const GEM = (c, x, y, r, col = '#5ff3ff') => {                      // a faceted gem
  c.save(); c.translate(x, y);
  c.fillStyle = col; c.beginPath(); c.moveTo(-r, -r * 0.35); c.lineTo(-r * 0.5, -r * 0.8); c.lineTo(r * 0.5, -r * 0.8); c.lineTo(r, -r * 0.35); c.lineTo(0, r); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.8); c.lineTo(0, -r * 0.35); c.lineTo(-r, -r * 0.35); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,60,120,0.35)'; c.beginPath(); c.moveTo(r, -r * 0.35); c.lineTo(0, r); c.lineTo(0, -r * 0.35); c.closePath(); c.fill();
  c.restore();
};
const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const F = (px, w = 'bold') => `${w} ${px}px "DejaVu Sans", sans-serif`;
function screenShop(pressed) {
  return (c, cv) => {
    const W = cv.width, H = cv.height;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7a3cff'); g.addColorStop(1, '#3a17a8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = F(76); c.fillText('GEM SHOP', W / 2, 110);
    GEM(c, W / 2, H * 0.36, 150);
    c.font = F(62); c.fillStyle = '#ffe14a'; c.fillText(pressed ? '+100,000' : '1,000,000', W / 2, H * 0.58);
    c.font = F(54); c.fillStyle = '#fff'; c.fillText('GEMS', W / 2, H * 0.58 + 70);
    rrect(c, W * 0.14, H * 0.74, W * 0.72, 150, 40); c.fillStyle = pressed ? '#138a34' : '#2bd45a'; c.fill();
    if (!pressed) { rrect(c, W * 0.14, H * 0.74 + 120, W * 0.72, 30, 14); c.fillStyle = '#138a34'; c.fill(); }
    c.font = F(96); c.fillStyle = '#fff'; c.fillText('BUY', W / 2, H * 0.74 + 78 + (pressed ? 8 : 0));
  };
}
function screenBought(c, cv) {
  const W = cv.width, H = cv.height;
  c.fillStyle = '#1fae4e'; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.beginPath(); c.arc(W / 2, H * 0.22, 120, 0, PI * 2); c.fill();
  c.strokeStyle = '#1fae4e'; c.lineWidth = 36; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(W / 2 - 60, H * 0.22); c.lineTo(W / 2 - 12, H * 0.22 + 48); c.lineTo(W / 2 + 66, H * 0.22 - 50); c.stroke();
  for (const [x, y, r] of [[W * 0.2, H * 0.44, 50], [W * 0.5, H * 0.42, 70], [W * 0.8, H * 0.44, 50]]) GEM(c, x, y, r);
  c.font = F(88); c.lineWidth = 14; c.strokeStyle = '#0b5a25'; c.strokeText('1,000,000', W / 2, H * 0.57); c.fillStyle = '#ffe14a'; c.fillText('1,000,000', W / 2, H * 0.57);
  c.fillStyle = '#fff'; c.font = F(64); c.fillText('GEMS', W / 2, H * 0.57 + 84);
  c.font = F(58); c.fillText('THANK YOU', W / 2, H * 0.8); c.fillText('FOR BUYING!', W / 2, H * 0.8 + 70);
}
function screenDragon(c, cv) {
  const W = cv.width, H = cv.height;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d0261d'); g.addColorStop(1, '#5a0d0a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // a simple green dragon head with X eyes
  c.save(); c.translate(W / 2, H * 0.33);
  c.fillStyle = '#3fbf4a'; c.beginPath(); c.ellipse(0, 0, 170, 130, 0, 0, PI * 2); c.fill();
  c.beginPath(); c.ellipse(0, 90, 120, 70, 0, 0, PI * 2); c.fill();
  c.fillStyle = '#ffd23a'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 90, -100); c.lineTo(sx * 150, -220); c.lineTo(sx * 140, -80); c.closePath(); c.fill(); }
  c.strokeStyle = '#111'; c.lineWidth = 16; c.lineCap = 'round';
  for (const sx of [-1, 1]) { const ex = sx * 70, ey = -20; c.beginPath(); c.moveTo(ex - 28, ey - 28); c.lineTo(ex + 28, ey + 28); c.moveTo(ex + 28, ey - 28); c.lineTo(ex - 28, ey + 28); c.stroke(); }
  c.fillStyle = '#111'; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 40, 90, 12, 0, PI * 2); c.fill(); }
  c.restore();
  c.fillStyle = '#fff'; c.font = F(86); c.fillText('DRAGON', W / 2, H * 0.62); c.fillText('BOSS', W / 2, H * 0.62 + 92);
  c.fillStyle = '#ffe14a'; c.font = F(66); c.fillText('DEFEATED!', W / 2, H * 0.84);
  c.font = F(70); c.fillText('★ ★ ★', W / 2, H * 0.84 + 80);
}
const SCREEN_COL = { shop: '#8a5cff', shopP: '#8a5cff', bought: '#3fdc6e', dragon: '#ff5a3a' };

export function setup(s) {
  const P = s.phone = s.prim('group', []); P.rotation.order = 'YXZ';
  const PW = 0.085, PH = 0.16;
  s.prim('box', [PW, PH, 0.012], { color: '#1a1a22', rough: 0.35, metal: 0.4, parent: P });
  s.prim('box', [PW * 1.02, PH * 1.02, 0.008], { color: '#ff6fae', rough: 0.6, parent: P, pos: [0, 0, -0.004] });       // Mom's pink case on the back
  s.screens = {};
  const mk = (k, draw) => { const m = s.label(P, [], { w: PW * 0.9, h: PH * 0.9, bg: '#000', px: 512, draw, emissive: 0.16 }); m.position.z = 0.0065; s.screens[k] = m; };
  mk('shop', screenShop(false)); mk('shopP', screenShop(true)); mk('bought', screenBought); mk('dragon', screenDragon);
  s.thumb = s.prim('group', []);
  const th = s.prim('box', [0.028, 0.06, 0.026], { color: '#F2B890', rough: 0.6, parent: s.thumb, pos: [0, -0.03, 0] }); th.rotation.z = 0.35;
  s.prim('box', [0.02, 0.012, 0.004], { color: '#f7d3c0', rough: 0.4, parent: s.thumb, pos: [0.004, -0.005, 0.014] });     // thumbnail
  s.phoneGlow = s.addLight('point', { color: '#a58cff', distance: 0.9, pos: [0, 0.6, 0] });
  // sparkly gems that pop off the phone while she spams BUY
  s.pops = [];
  for (let i = 0; i < 10; i++) { const col = ['#5ff3ff', '#ffe14a', '#ff7fd0'][i % 3]; s.pops.push(s.prim('sphere', [0.012], { color: col, emissive: col, ei: 2.2, cast: false })); }
}

// ---- per-frame state (a pure function of the beat, so frames render in any order)
const ORDER = ['hook', 'spam', 'gasp', 'shove', 'who', 'blame', 'gave', 'play', 'week', 'aweek', 'bye', 'dragon', 'nobody', 'brag', 'oops', 'busted', 'month', 'amonth', 'loop'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id];
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(n); if (o) o.visible = false; }
  s.setClock('9:40');
  const lit = i > I.shove || (c.id === 'shove' && c.t > c.dur - 0.35) ? 1 : 0;
  const off = c.id === 'loop' && c.t > c.dur - 0.32;                    // the light clicks off -> frame 1 is dark again
  s.setLights(off ? 0 : lit); s.setDoor(i >= I.who || lit ? 1 : 0);
  if (c.id === 'loop') s.setDoor(1);
  s.mom.group.visible = false;
  for (const p of s.pops) p.visible = false;
  s.thumb.visible = false;
  s.phone.visible = true; showScreen(s, 'shop');
  s.phoneGlow.intensity = 0;
  s.dark = !(off ? 0 : lit);
}
function showScreen(s, k) { for (const [n, m] of Object.entries(s.screens)) m.visible = n === k; s.phoneGlow.color.set(SCREEN_COL[k]); s.scr = k; }
// put the phone in front of a character's chest, screen facing them (tilt back so it faces their eyes); fw/drop are in units of the character scale
function phoneAt(s, ch, { fw = 0.27, drop = 0.2, side = 0, tilt = 30, roll = 0, k = 1.4 } = {}) {
  const h = ch.headPos(), f = ch.facing(), sc = ch.scale;
  const x = h.x + sin(f) * fw * sc + cos(f) * side * sc, z = h.z + cos(f) * fw * sc - sin(f) * side * sc, y = h.y - drop * sc;
  s.phone.position.set(x, y, z); s.phone.rotation.set(-rad(tilt), f + PI, rad(roll)); s.phone.scale.setScalar(k);
  s.phoneGlow.position.set(x - sin(f) * 0.06, y + 0.03, z - cos(f) * 0.06);
  s.phoneGlow.intensity = s.dark ? 0.9 : 0.15;
}
function phoneLerp(s, A, B, u, arc = 0.08) {                          // hand-off: from pose A to pose B (both [x,y,z,yaw])
  const e = easeInOut(sat(u));
  s.phone.position.set(lerp(A[0], B[0], e), lerp(A[1], B[1], e) + sin(e * PI) * arc, lerp(A[2], B[2], e));
  s.phone.rotation.set(-rad(30), lerp(A[3], B[3], e), sin(e * PI) * 0.6);
  s.phoneGlow.position.copy(s.phone.position); s.phoneGlow.intensity = s.dark ? 0.9 : 0.15;
}
// the insert: phone straight to camera; tapT >= 0 shows Dottie's thumb jabbing the BUY button
function phoneInsert(s, tapT = -1) {
  s.phone.position.set(...INS); s.phone.rotation.set(0, 0, 0); s.phone.scale.setScalar(1);
  s.phoneGlow.position.set(INS[0], INS[1], INS[2] + 0.12); s.phoneGlow.intensity = 0.08;
  if (tapT >= 0) { const d = Math.max(0, sin(tapT * 5.5 * PI * 2)); s.thumb.visible = true; s.thumb.position.set(INS[0] + 0.03, INS[1] - 0.06, INS[2] + 0.02 + 0.03 * (1 - d)); s.thumb.rotation.set(-0.3, 0, 0.2); }
}
const snap = s => [s.phone.position.x, s.phone.position.y, s.phone.position.z, s.phone.rotation.y];
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
// insert shot over a character's shoulder onto the phone screen (camera positions computed from the marks, no hand tracking needed)
const overShoulder = (who, P, f, sc, o = {}) => {
  const fr = rad(f), hy = { bean: 0.62, dottie: 0.7, mom: 1.02 }[who];
  const back = o.back ?? 0.13, up = o.up ?? 0.12, side = o.side ?? 0.09;
  const pos = [P[0] - sin(fr) * back * sc + cos(fr) * side * sc, hy + up * sc, P[1] - cos(fr) * back * sc - sin(fr) * side * sc];
  const look = [P[0] + sin(fr) * 0.2 * sc, hy - 0.2 * sc, P[1] + cos(fr) * 0.2 * sc];
  return { pos, look, fov: o.fov ?? 34, focus: look, dolly: [0, 0, 0] };
};
// tap animation: right thumb jabs (a small nod of the right arm)
const tap = (t, rate = 7) => Math.max(0, sin(t * rate * PI * 2)) * 8;

export const beats = [
  // 1 ─ HOOK: dark room, Dottie's face lit by the phone. Bean: "Dottie, NO! Not Mom's PHONE!"
  { id: 'hook', line: 'L01', music: 'sneak', pad: [0.07, 0.15], cutAt: ['w:phone-0.05'],
    shots: [{ ...twoCam, pos: [0.0, 1.0, 1.35] }, insertCam],
    sfx: [{ at: 0.05, name: 'blip', gain: 0.5 }, { at: 0.5, name: 'blip', gain: 0.4 }, { at: 'w:phone', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const reach = backOut(seg(c.t, 0.05, 0.35));
      const d = s.dottie.at(DL[0], DL[1], FD + 10).pose({ armL: [62, -6, 0], armR: [62 + tap(c.T, 3), -6, 0], head: [16, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0, -0.6] });
      phoneAt(s, d); showScreen(s, 'shop');
      if (c.t >= qf(c.w('phone') - 0.05)) phoneInsert(s, 0.3);
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, reach), lerp(30, 0, reach), 0], head: [6, yawTo(BR, FB, DL) * 0.8, 0], torso: [8 * reach, 0, 0] })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'scream', look: [-0.6, -0.1] });
    } },
  // 2 ─ giggling: "Just ONE teeny gem..."  -> she spams BUY: ka-ching x6, the counter flies up -> 1,000,000 GEMS, THANK YOU
  { id: 'spam', line: 'L02', pad: [0.05, 0.95], cutAt: ['w:gem-0.05'],
    shots: [{ ...dotCU, yaw: -6, pitch: -4 }, insertCam],
    sfx: [{ at: 'w:gem+0.45', name: 'kaching', gain: 0.55 }, { at: 'w:gem+0.65', name: 'kaching', gain: 0.55 }, { at: 'w:gem+0.85', name: 'kaching', gain: 0.6 }, { at: 'w:gem+1.0', name: 'kaching', gain: 0.6 }, { at: 'w:gem+1.15', name: 'kaching', gain: 0.7 }, { at: -0.45, name: 'ding', gain: 0.7 }, { at: -0.45, name: 'sparkle', gain: 0.6 }],
    act(s, c) {
      const g = c.w('gem'), spam = c.t > g + 0.4 && c.t < c.dur - 0.45, done = c.t >= c.dur - 0.45;
      const tp = spam ? tap(c.t, 5.5) * 1.6 : tap(c.t, 1.2) * 0.5;
      const d = s.dottie.at(DL[0], DL[1], FD + 10).pose({ armL: [62, -6, 0], armR: [62 + tp, -6, 0], head: [16 - (done ? 10 : 0), 0, 0], torso: [6, 0, 0] })
        .expr(done ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, -0.4] } : { eyes: spam ? 'happy' : 'half', brows: 'raised', mouth: spam ? 'grin' : 'smirk', look: [0, -0.6] });
      phoneAt(s, d);
      showScreen(s, done ? 'bought' : spam && ((c.t - g - 0.4) * 5.5 % 1) < 0.5 ? 'shopP' : 'shop');
      const ins = c.t >= qf(g - 0.05); if (ins) phoneInsert(s, done ? -1 : spam ? c.t - g - 0.4 : 0.3);
      if (spam && ins) for (const [k, p] of s.pops.entries()) {                // little gems hop off the screen
        const u = ((c.t - g - 0.4) * 1.6 + k / s.pops.length) % 1; p.visible = true;
        const a = k * 2.4; p.position.set(INS[0] + sin(a) * 0.09 * u, INS[1] + 0.02 + 0.1 * u - 0.05 * u * u, INS[2] + 0.02 + 0.03 * u); p.scale.setScalar(0.5);
      }
      s.bean.at(BR[0], BR[1], FB).pose({ armL: [-8, 30, 0], armR: [80, 0, 0], head: [6, yawTo(BR, FB, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.6, -0.1] });
    } },
  // 3 ─ Bean: "You bought a MILLION gems!"  -> insert: 1,000,000 GEMS, THANK YOU FOR BUYING
  { id: 'gasp', line: 'L03', pad: [0.05, 0.15], cutAt: ['w:million'],
    shots: [beanCam, insertCam],
    sfx: [{ at: 0.05, name: 'sting', gain: 0.4 }],
    act(s, c) {
      const gp = backOut(seg(c.t, 0.0, 0.3));
      s.bean.at(BR[0], BR[1], FB - 6).pose({ armL: [lerp(-8, 110, gp), 20, 0], armR: [lerp(80, 110, gp), 20, 0], head: [4, yawTo(BR, FB - 6, DL) * 0.7, 0], torso: [-6 * gp, 0, 0] })
        .expr({ eyes: 'shock', brows: 'raised', mouth: 'scream', look: [-0.6, -0.1] });
      const d = s.dottie.at(DL[0], DL[1], FD + 10).pose({ ...PHONE_ARMS, head: [8, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4, look: [0, -0.5] });
      phoneAt(s, d); showScreen(s, 'bought');
      if (c.t >= qf(c.w('million'))) phoneInsert(s);
    } },
  // 4 ─ footsteps! Dottie: "Here. HOLD this."  shoves the phone into Bean's hands; the light snaps on: Mom in the doorway
  { id: 'shove', line: 'L04', pad: [0.35, 0.45], cuts: 1,
    shots: [{ ...twoCam, pos: [0.0, 1.0, 1.35] }],
    sfx: [{ at: 0.0, name: 'step', gain: 0.5 }, { at: 0.18, name: 'step', gain: 0.55 }, { at: 'w:hold', name: 'whoosh', gain: 0.6 }, { at: -0.4, name: 'click', gain: 0.8 }, { at: -0.37, name: 'creak', gain: 0.45 }],
    act(s, c) {
      const h = c.w('hold'), sv = smooth(seg(c.t, h - 0.15, h + 0.25)), turn = smooth(seg(c.t, 0.0, 0.25)), on = c.t > c.dur - 0.35;
      const d = s.dottie.at(DL[0], DL[1], lerp(FD + 10, FD - 6, turn)).pose({ armL: [lerp(62, 80, sv), lerp(-6, 4, sv), 0], armR: [lerp(62, 80, sv), lerp(-6, 4, sv), 0], head: [6, sv > 0.9 ? yawTo(DL, FD - 6, M1, 80) * 0.8 : yawTo(DL, FD, BR) * 0.5, 0], torso: [8 * sv, 0, 0], auto: { blink: false } })
        .expr(sv > 0.9 ? { eyes: 'happy', brows: 'raised', mouth: 'smile', look: [-0.6, 0] } : { eyes: 'wide', brows: 'worried', mouth: 'whisper', sweat: true, look: [0.6, 0] });
      const b = s.bean.at(BR[0], BR[1], FB).pose({ armL: [lerp(-8, 62, sv), lerp(30, -6, sv), 0], armR: [lerp(30, 62, sv), lerp(20, -6, sv), 0], head: [6, yawTo(BR, FB, DL) * 0.8 * (1 - (on ? 1 : 0)), 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'o', look: [-0.8, 0] } : { eyes: 'wide', brows: 'worried', mouth: 'o', look: [-0.6, -0.1] });
      phoneAt(s, d); const A = snap(s); phoneAt(s, b); const B = snap(s);
      phoneLerp(s, A, B, sv); showScreen(s, 'bought');
      if (on) momAt(s, M1, FM1).pose({ ...HIPS, head: [-12, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'flat', look: [0.2, 0.4] });
    } },
  // 5 ─ Mom in the doorway: "WHO just spent ALL my money?!"
  { id: 'who', line: 'L05', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:all-0.05'],
    shots: [doorCam, { ...beanCam, dist: 0.8, yaw: 14 }],
    sfx: [{ at: 'w:who', name: 'sting', gain: 0.45 }, { at: 'w:money', name: 'thud', gain: 0.5 }],
    act(s, c) {
      momAt(s, M1, FM1).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 70, backOut(seg(c.t, 0.1, 0.35))), 10, 0], head: [-10, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [0.2, 0.4] });
      const b = s.bean.at(BR[0], BR[1], FB - 10).pose({ ...PHONE_ARMS, head: [6, yawTo(BR, FB - 10, M1, 80) * 0.8, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.8, 0] });
      phoneAt(s, b); showScreen(s, 'bought');
      s.dottie.at(DL[0], DL[1], FD - 6).pose({ armL: [-8, 15, 0], armR: [-8, 15, 0], head: [6, yawTo(DL, FD - 6, M1, 80) * 0.8, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [-0.8, 0] });
    } },
  // 6 ─ instant fake tears: (sob, sob) "BEAN did it! He's HOLDING it!"  (Mom marches in)
  { id: 'blame', line: 'L06', music: 'comedy', pad: [0.05, 0.15], cutAt: ['w:bean-0.05', 'w:holding-0.05'],
    shots: [momWalk, { ...dotCam, dist: 0.74, yaw: -14 }, { ...beanCam, dist: 0.74, yaw: 18 }],
    sfx: [{ at: 0.0, name: 'step', gain: 0.4 }, { at: 0.35, name: 'step', gain: 0.4 }, { at: 0.7, name: 'step', gain: 0.4 }, { at: 1.05, name: 'step', gain: 0.4 }, { at: 'w:bean', name: 'pop', gain: 0.6 }, { at: 'w:holding', name: 'ding', gain: 0.5 }],
    act(s, c) {
      const go = smooth(seg(c.t, 0.0, 1.25)), P = mix2(M1, MM, go), bn = c.w('bean'), pt = backOut(seg(c.t, bn - 0.1, bn + 0.1));
      momAt(s, P, go < 1 ? faceTo(M1, MM) * (1 - go) + FM * go : FM).pose({ ...HIPS, head: [-10, go > 0.8 ? yawTo(MM, FM, DL) * 0.6 : 0, 0], ...(go > 0 && go < 1 ? walk(c, 0.8, 9) : {}) })
        .expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.3, 0.4] });
      const sob = c.t < bn, peek = c.t > c.w('holding') + 0.3;
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ armL: sob ? [120, 30, 0] : [-8, 20, 0], armR: sob ? [120, 30, 0] : [lerp(-8, 86, pt), lerp(30, -20, pt), 0], head: [sob ? 18 + 6 * sin(c.T * 14) : 4, sob ? 0 : yawTo(DL, FD - 4, MM) * 0.5, 0], torso: [sob ? 12 : 0, 0, 0] })
        .expr(sob ? { eyes: 'closed', brows: 'sad', mouth: 'wobble', blush: 0.5 } : peek ? { eyes: 'half', brows: 'sad', mouth: 'smirk', look: [0.7, 0] } : { eyes: 'sad', brows: 'sad', mouth: 'wobble', look: [0.5, 0] });
      const b = s.bean.at(BR[0], BR[1], FB - 10).pose({ ...PHONE_ARMS, head: [6, yawTo(BR, FB - 10, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true, look: [-0.7, 0] });
      phoneAt(s, b); showScreen(s, 'bought');
    } },
  // 7 ─ Bean: "She just GAVE it to me!"
  { id: 'gave', line: 'L07', pad: [0.05, 0.15],
    shots: [{ ...beanCam, yaw: 26 }],
    sfx: [{ at: 'w:gave', name: 'boing', gain: 0.45 }],
    act(s, c) {
      const hop = Math.abs(sin(c.t * 11)) * 0.03 * (c.t > c.w('gave') && c.t < c.w('gave') + 0.4 ? 1 : 0);
      const b = s.bean.at(BR[0], BR[1], FB - 10, hop).pose({ armL: [62, -6, 0], armR: [62, -6, 0], head: [8, yawTo(BR, FB - 10, MM) * 0.7, 0], torso: [-4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.6, -0.2] });
      phoneAt(s, b, { fw: 0.24, tilt: 10 }); showScreen(s, 'bought');
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ armL: [-8, 20, 0], armR: [-8, 20, 0], head: [4, yawTo(DL, FD - 4, MM) * 0.5, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'wobble' });
      momAt(s, MM, FM).pose({ ...HIPS, head: [-10, yawTo(MM, FM, BR) * 0.6, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'frown', look: [0.4, 0.4] });
    } },
  // 8 ─ sniffling, angelic: "I don't even KNOW how to play..."
  { id: 'play', line: 'L08', pad: [0.05, 0.2], cutAt: ['w:know-0.1'],
    shots: [{ ...dotCU, yaw: -16 }, momCam],
    sfx: [{ at: 'w:know', name: 'sparkle', gain: 0.45 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD - 8).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [2, yawTo(DL, FD - 8, MM) * 0.6, 8 * sin(c.t * 3)] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'wobble', blush: 0.5, look: [-0.4, 0.3] });
      const b = s.bean.at(BR[0], BR[1], FB - 10).pose({ ...PHONE_ARMS, head: [8, yawTo(BR, FB - 10, DL) * 0.8, 0] }).expr({ eyes: 'shock', brows: 'angry', mouth: 'o', look: [-0.6, 0] });
      phoneAt(s, b); showScreen(s, 'bought');
      momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [-8, 30, 0], head: [-6, yawTo(MM, FM, DL) * 0.8, 6] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'flat', look: [0.4, 0.5] });
    } },
  // 9 ─ Mom takes the phone from Bean: "Bean. NO screens for a WEEK."
  { id: 'week', line: 'L09', pad: [0.05, 0.15], cutAt: ['w:no-0.05'],
    shots: [{ ...momCam, yaw: -30, dist: 1.05 }, threeCam],
    sfx: [{ at: 'w:bean', name: 'tick', gain: 0.5 }, { at: 'w:no', name: 'whoosh', gain: 0.5 }, { at: 'w:week', name: 'wah', gain: 0.5 }],
    act(s, c) {
      const tk = smooth(seg(c.t, c.w('no') - 0.2, c.w('no') + 0.25));
      const m = momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 50, tk), lerp(30, 6, tk), 0], head: [-8, yawTo(MM, FM, BR) * 0.6, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.4, 0.4] });
      const b = s.bean.at(BR[0], BR[1], FB - 10).pose({ armL: [lerp(62, -8, tk), lerp(-6, 30, tk), 0], armR: [lerp(62, -8, tk), lerp(-6, 30, tk), 0], head: [8, yawTo(BR, FB - 10, MM) * 0.7, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o', look: [-0.6, -0.2] });
      phoneAt(s, b); const A = snap(s); phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); const B = snap(s);
      phoneLerp(s, A, B, tk, 0.1); showScreen(s, 'bought');
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ armL: [-8, 20, 0], armR: [-8, 20, 0], head: [4, yawTo(DL, FD - 4, MM) * 0.5, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'flat', look: [0.5, 0] });
    } },
  // 10 ─ Bean: "A WEEK?!"
  { id: 'aweek', line: 'L10', pad: [0.05, 0.2],
    shots: [{ ...beanCam, dist: 0.7, yaw: 16, shake: 0.2 }],
    sfx: [{ at: 'w:week', name: 'boing', gain: 0.5 }],
    act(s, c) {
      const wk = c.w('week'), hop = Math.abs(sin((c.t - wk) * 11)) * 0.04 * (c.t > wk && c.t < wk + 0.5 ? 1 : 0);
      s.bean.at(BR[0], BR[1], FB - 10, hop).pose({ armL: [150, 30, 0], armR: [150, 30, 0], head: [10, yawTo(BR, FB - 10, MM) * 0.5, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [-0.5, -0.2] });
      const m = momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.4, 0.4] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'bought');
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ ...HIPS, head: [4, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 11 ─ behind Mom's back, Dottie waves: "Bye-bye, screens!"  (Mom looks down at the phone)
  { id: 'bye', line: 'L11', pad: [0.05, 0.25],
    shots: [{ ...dotCU, yaw: 18 }],
    sfx: [{ at: 0.05, name: 'squeak', gain: 0.35 }],
    act(s, c) {
      const wave = sin(c.t * 16) * 22;
      s.dottie.at(DL[0], DL[1], FD + 6).pose({ armL: [-8, 20, 0], armR: [150, 20 + wave, 0], head: [6, yawTo(DL, FD + 6, BR) * 0.8, 10] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', look: [0.7, 0] });
      const m = momAt(s, MM, FM - 30).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [14, 0, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat', look: [0, -0.6] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      s.bean.at(BR[0], BR[1], FB - 10).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [16, 0, 0], torso: [8, 0, 0] }).expr({ eyes: 'sad', brows: 'sad', mouth: 'frown', look: [-0.4, -0.3] });
    } },
  // 12 ─ the trap. Mom, reading the phone: "Huh. Whoever did this beat the DRAGON boss."  -> insert: DRAGON BOSS DEFEATED
  { id: 'dragon', line: 'L12', music: 'stop', pad: [0.05, 0.2], cutAt: ['w:dragon-0.1'],
    shots: [{ on: 'mom', dist: 1.0, yaw: -20, pitch: -6, fov: 46 }, insertCam],
    sfx: [{ at: 'w:huh', name: 'tick', gain: 0.5 }, { at: 'w:dragon', name: 'rumble', gain: 0.4 }, { at: 'w:dragon', name: 'sting', gain: 0.35 }],
    act(s, c) {
      const m = momAt(s, MM, FM - 30).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [14, 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: c.t > c.w('dragon') ? 'o' : 'flat', look: [0, -0.6] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      if (c.t >= qf(c.w('dragon') - 0.1)) phoneInsert(s);
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ ...HIPS, head: [4, yawTo(DL, FD - 4, MM) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'smile', look: [-0.5, 0] });
      s.bean.at(BR[0], BR[1], FB - 10).pose({ armL: [-8, 10, 0], armR: [-8, 10, 0], head: [10, yawTo(BR, FB - 10, MM) * 0.6, 0] }).expr({ eyes: 'half', brows: 'sad', mouth: 'frown', look: [-0.5, 0] });
    } },
  // 13 ─ Mom, slyly, eyes sliding to the kids: "NOBODY beats the dragon boss."  -> Dottie swelling with pride
  { id: 'nobody', line: 'L13', pad: [0.05, 0.2], cutAt: ['w:dragon-0.05'],
    shots: [{ on: 'mom', dist: 0.95, yaw: -34, pitch: 2, fov: 44 }, { ...dotCam, dist: 0.7, yaw: -10, pitch: 2 }],
    sfx: [{ at: 'w:nobody', name: 'tick', gain: 0.45 }, { at: 'w:dragon', name: 'squeak', gain: 0.3 }],
    act(s, c) {
      const sl = smooth(seg(c.t, 0.2, 0.6)), puff = smooth(seg(c.t, c.w('dragon') - 0.2, c.dur));
      const m = momAt(s, MM, FM - 30).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [lerp(14, 0, sl), yawTo(MM, FM - 30, DL) * 0.4 * sl, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.6 * sl, -0.2] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ armL: [-8, lerp(20, 45, puff), 0], armR: [-8, lerp(20, 45, puff), 0], head: [lerp(4, -10, puff), yawTo(DL, FD - 4, MM) * 0.5, 0], torso: [-10 * puff, 0, 0], squash: 1 + 0.03 * puff }).expr({ eyes: 'happy', brows: 'raised', mouth: puff > 0.5 ? 'grin' : 'smile', blush: 0.3 * puff, look: [-0.5, 0] });
      s.bean.at(BR[0], BR[1], FB - 10).pose({ ...HIPS, head: [8, yawTo(BR, FB - 10, MM) * 0.6, 0] }).expr({ eyes: 'half', brows: 'sad', mouth: 'frown', look: [-0.5, 0] });
    } },
  // 14 ─ Dottie leaps: "I DID! FIRST try! I'm the BEST player EVER!"
  { id: 'brag', line: 'L14', pad: [0.05, 0.15], cutAt: ['w:first-0.05', 'w:best-0.1'],
    shots: [{ ...dotCam, dist: 0.95, yaw: -16, pitch: -2 }, { ...dotCam, dist: 0.75, yaw: -26 }, threeCam],
    sfx: [{ at: 'w:did', name: 'boing', gain: 0.5 }, { at: 'w:first', name: 'sparkle', gain: 0.4 }, { at: 'w:best', name: 'jingle', gain: 0.35 }],
    act(s, c) {
      const jumpT = c.t - c.w('did') + 0.1, jump = jumpT > 0 && jumpT < 0.5 ? sin(jumpT / 0.5 * PI) * 0.12 : 0;
      const flex = c.t > c.w('best') - 0.1;
      s.dottie.at(DL[0], DL[1], FD - 4, jump).pose({ armL: flex ? [100, 60, 0] : [160, 25, 0], armR: flex ? [100, 60, 0] : [160, 25, 0], head: [-6, yawTo(DL, FD - 4, MM) * 0.4, 0], torso: [-8, 0, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'scream', blush: 0.4 });
      const m = momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.5, 0.4] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      s.bean.at(BR[0], BR[1], FB - 10).pose({ ...HIPS, head: [8, yawTo(BR, FB - 10, DL) * 0.8, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o', look: [-0.6, 0] });
    } },
  // 15 ─ freeze, arms still up: "...oops."
  { id: 'oops', line: 'L15', music: 'stop', pad: [0.15, 0.4],
    shots: [{ ...dotCU, dist: 0.6, yaw: -10, pitch: 2 }],
    sfx: [{ at: 0.0, name: 'scratch', gain: 0.5 }, { at: 0.3, name: 'cricket', gain: 0.5 }],
    act(s, c) {
      const dn = smooth(seg(c.t, 0.6, 1.2));
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ armL: [lerp(100, -8, dn), lerp(60, 15, dn), 0], armR: [lerp(100, -8, dn), lerp(60, 15, dn), 0], head: [4, yawTo(DL, FD - 4, MM) * 0.5, 0], auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.7, 0.2] });
      const m = momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.5, 0.4] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      s.bean.at(BR[0], BR[1], FB - 10).pose({ ...HIPS, head: [8, yawTo(BR, FB - 10, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.6, 0] });
    } },
  // 16 ─ Bean, pointing: "BUSTED!"
  { id: 'busted', line: 'L16', music: 'panic', pad: [0.05, 0.2],
    shots: [{ ...beanCam, dist: 0.72, yaw: 20 }],
    sfx: [{ at: 'w:busted', name: 'sting', gain: 0.5 }, { at: 'w:busted', name: 'pop', gain: 0.6 }],
    act(s, c) {
      const pt = backOut(seg(c.t, 0.0, 0.2));
      s.bean.at(BR[0], BR[1], FB - 6).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 88, pt), lerp(30, 4, pt), 0], head: [6, yawTo(BR, FB - 6, DL) * 0.8, 0], torso: [6 * pt, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'scream', look: [-0.6, 0] });
      s.dottie.at(DL[0], DL[1], FD - 4).pose({ armL: [-8, 15, 0], armR: [-8, 15, 0], head: [4, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      const m = momAt(s, MM, FM).pose({ armL: [-8, 30, 0], armR: [50, 6, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [0.5, 0.4] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
    } },
  // 17 ─ Mom: "Dottie. NO screens for a MONTH."
  { id: 'month', line: 'L17', pad: [0.05, 0.15], cutAt: ['w:no-0.1'],
    shots: [{ ...momCam, yaw: -40, dist: 1.0 }, { ...twoCam, pos: [-0.1, 1.0, 1.3] }],
    sfx: [{ at: 'w:dottie', name: 'tick', gain: 0.5 }, { at: 'w:month', name: 'thud', gain: 0.5 }, { at: 'w:month', name: 'wah', gain: 0.45 }],
    act(s, c) {
      const m = momAt(s, MM, FM).pose({ armL: [120, 10, 0], armR: [50, 6, 0], head: [-6, yawTo(MM, FM, DL) * 0.8, 0], torso: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'frown', look: [0.5, 0.4] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [-8, 15, 0], armR: [-8, 15, 0], head: [2, yawTo(DL, FD - 10, MM) * 0.7, 0] }).expr({ eyes: 'sad', brows: 'worried', mouth: 'wobble', sweat: true, look: [-0.6, 0.2] });
      s.bean.at(BR[0], BR[1], FB - 10).pose({ ...HIPS, head: [8, yawTo(BR, FB - 10, DL) * 0.8, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', look: [-0.6, 0] });
    } },
  // 18 ─ Dottie: "A MONTH?!"
  { id: 'amonth', line: 'L18', pad: [0.05, 0.2],
    shots: [{ ...dotCam, dist: 0.66, yaw: -14, shake: 0.3 }],
    sfx: [{ at: 'w:month', name: 'boom', gain: 0.4 }],
    act(s, c) {
      s.dottie.at(DL[0], DL[1], FD - 10).pose({ armL: [150, 35, 0], armR: [150, 35, 0], head: [10, yawTo(DL, FD - 10, MM) * 0.5, 0], torso: [-6, 0, 0], squash: 1.03 }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', look: [-0.5, 0.2] });
      const m = momAt(s, MM, FM).pose({ ...HIPS, armR: [50, 6, 0], head: [-10, yawTo(MM, FM, DL) * 0.8, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.5, 0.4] });
      phoneAt(s, m, { fw: 0.2, drop: 0.32, side: 0.08, tilt: 40 }); showScreen(s, 'dragon');
      s.bean.at(BR[0], BR[1], FB - 10).pose({ ...HIPS, head: [8, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    } },
  // 19 ─ LOOP: Mom walks out with the phone at her side; Dottie's eyes follow it, she tiptoes after... click, lights off -> frame 1
  { id: 'loop', dur: 1.75,
    shots: [loopCam],
    sfx: [{ at: 0.1, name: 'step', gain: 0.4 }, { at: 0.5, name: 'step', gain: 0.4 }, { at: 0.9, name: 'step', gain: 0.4 }, { at: 0.75, name: 'tick', gain: 0.35 }, { at: 1.1, name: 'tick', gain: 0.35 }, { at: 1.43, name: 'click', gain: 0.8 }],
    act(s, c) {
      const go = smooth(seg(c.t, 0.0, 1.4)), P = mix2(MM, MX, go), fM = faceTo(MM, MX);
      const m = momAt(s, P, fM).pose({ armL: [-8, 30, 0], armR: [-8, 20, 0], head: [-8, 0, 0], ...walk(c, 0.8, 9) }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
      // phone dangling at her right side, screen still glowing
      const f = m.facing(), h = m.headPos(), side = -0.24 * 1.65;
      s.phone.position.set(h.x + cos(f) * side * -1, h.y - 0.75, h.z - sin(f) * side * -1); s.phone.rotation.set(0, f + PI / 2, 0); s.phone.scale.setScalar(1); showScreen(s, 'dragon');
      const tt = smooth(seg(c.t, 0.5, 1.7)), D = mix2(DL, [-0.75, -0.35], tt), lift = Math.abs(sin(c.T * 7)) * 0.025 * (tt > 0 && tt < 1 ? 1 : 0);
      s.dottie.at(D[0], D[1], faceTo(DL, MX) * tt + (FD - 10) * (1 - tt), lift).pose({ armL: [40, 40, 0], armR: [40, 40, 0], head: [4, 0, 0], torso: [14 * tt, 0, 0], ...(tt > 0 && tt < 1 ? walk(c, 0.5, 7) : {}) })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [-0.8, -0.2] });
      s.bean.at(BR[0], BR[1], FB - 10).pose({ ...HIPS, head: [8, yawTo(BR, FB - 10, DL) * 0.9, 0] }).expr({ eyes: c.t > 1.2 ? 'shock' : 'happy', brows: c.t > 1.2 ? 'worried' : 'raised', mouth: c.t > 1.2 ? 'o' : 'smile', look: [-0.8, 0] });
    } },
];
