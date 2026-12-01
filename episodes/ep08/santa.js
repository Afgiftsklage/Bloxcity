// EP08 — the Santa video call: an original 2D toy-style Santa drawn on a canvas every frame (same idea as EP05's drawGame).
// Pure canvas 2D, no imports, so shots.js stays loadable from node (tools/retime.mjs).
// drawSanta(c, W, H, g)   canvas is 1024 x 1792 (the tablet screen, 0.40 x 0.70 m)
//   g = { t, talk 0..1, mood, look:[x,y], lean 0..1, zoom 0..1 (extreme close-up on the eyes), red 0..1 (ominous tint), laugh 0..1, wave 0..1,
//         glasses 0..1, cane: { show 0..1, lick 0..1, drop 0..1, fling 0..1 }, card: { kind:'kids'|'mom', up 0..1, stamps:[0..1, …] } | null, palm 0..1 }
const INK = '#2a1d1a', SKIN = '#f6c7a4', RED = '#d8342c', DRED = '#a8231d', FUR = '#ffffff', FURSH = '#dfe6f2';
const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const sat = x => Math.min(1, Math.max(0, x)), lerp = (a, b, t) => a + (b - a) * t;
const MOODS = {   // eyes, brow height (px, negative = up), brow tilt (positive = angry), mouth
  jolly:   { eyes: 'happy', bh: -14, bt: -0.1, mouth: 'smile' },
  listen:  { eyes: 'open',  bh: -22, bt: -0.05, mouth: 'smile' },
  skeptic: { eyes: 'half',  bh: [-30, 14], bt: [-0.1, 0.3], mouth: 'flat' },
  lick:    { eyes: 'half',  bh: -6, bt: 0, mouth: 'smile' },
  freeze:  { eyes: 'wide',  bh: -34, bt: -0.25, mouth: 'flat' },
  ew:      { eyes: 'wince', bh: 4, bt: -0.35, mouth: 'tongue' },
  angry:   { eyes: 'angry', bh: 20, bt: 0.42, mouth: 'shout' },
  stern:   { eyes: 'stern', bh: 22, bt: 0.36, mouth: 'flat' },
  cheer:   { eyes: 'open',  bh: -26, bt: -0.08, mouth: 'smile' },
  smug:    { eyes: 'half',  bh: [-28, 6], bt: [-0.1, 0.2], mouth: 'smile' },
  tired:   { eyes: 'tired', bh: 2, bt: -0.3, mouth: 'flat' },
};
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const fillStroke = (c, fill, lw = 9) => { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
function cloud(c, pts, fill, lw = 9) {          // union of circles with one outline: stroke first (fat), then fill on top
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw * 2; for (const [x, y, r] of pts) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.stroke(); } }
  c.fillStyle = fill; for (const [x, y, r] of pts) { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); }
}
function mitten(c, x, y, rot, s = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  rr(c, -62, 30, 124, 70, 26); fillStroke(c, FUR);                                   // cuff
  c.beginPath(); c.ellipse(0, -30, 62, 74, 0, 0, 2 * PI); fillStroke(c, '#2f8a4c');  // green mitten
  c.beginPath(); c.ellipse(-62, -12, 26, 40, -0.5, 0, 2 * PI); fillStroke(c, '#2f8a4c');
  c.restore();
}
function caneShape(c, x, y, rot, s = 1, wet = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.lineCap = 'round';
  const path = () => { c.beginPath(); c.moveTo(0, 170); c.lineTo(0, -120); c.arc(52, -120, 52, PI, 0); c.lineTo(104, -70); };
  path(); c.strokeStyle = INK; c.lineWidth = 58; c.stroke();
  path(); c.strokeStyle = '#ffffff'; c.lineWidth = 42; c.stroke();
  c.save(); path(); c.lineWidth = 42; c.strokeStyle = '#e8203a'; c.setLineDash([26, 34]); c.stroke(); c.restore();
  if (wet > 0) { c.fillStyle = `rgba(160,225,255,${0.9 * wet})`; c.beginPath(); c.ellipse(104, -44, 13, 20, 0, 0, 2 * PI); c.fill(); }
  c.restore();
}
function kidIcon(c, x, y, s, who) {          // tiny toy-style portrait for the picture-in-picture and the list
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
  const hair = who === 'bean' ? '#7a4a2a' : who === 'dottie' ? '#4b2a7a' : '#7a4a2a', shirt = who === 'bean' ? '#f2c230' : who === 'dottie' ? '#ff7fb8' : '#3fae8a';
  rr(c, -46, 40, 92, 70, 14); fillStroke(c, shirt, 6);
  if (who === 'dottie') for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 54, -22, 20, 0, 2 * PI); fillStroke(c, hair, 6); }
  if (who === 'mom') { c.beginPath(); c.arc(0, -62, 22, 0, 2 * PI); fillStroke(c, hair, 6); }
  rr(c, -44, -44, 88, 86, 20); fillStroke(c, SKIN, 6);
  rr(c, -48, -52, 96, 30, 14); fillStroke(c, hair, 6);
  c.fillStyle = INK; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 17, 2, 7, 0, 2 * PI); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, 14, 13, 0.15 * PI, 0.85 * PI); c.stroke();
  c.restore();
}
function cookie(c, x, y, r, bite = true) {
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0, r, 0, 2 * PI); fillStroke(c, '#d9a05b', 6);
  c.fillStyle = '#5a3320'; for (const [a, d] of [[0.5, 0.5], [2.2, 0.55], [3.6, 0.4], [5.1, 0.6], [1.3, 0.1]]) { c.beginPath(); c.arc(cos(a) * r * d, sin(a) * r * d, r * 0.13, 0, 2 * PI); c.fill(); }
  if (bite) { c.globalCompositeOperation = 'destination-out'; for (const a of [-0.9, -0.55, -0.2]) { c.beginPath(); c.arc(cos(a) * r * 1.02, sin(a) * r * 1.02, r * 0.3, 0, 2 * PI); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  c.restore();
}
function stamp(c, x, y, text, k, rot = -0.2, size = 58) {       // k 0..1: slams in from big to its size
  if (k <= 0) return;
  const s = lerp(2.6, 1, sat(k * 1.6)); c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.globalAlpha = sat(k * 3);
  c.font = `bold ${size}px "DejaVu Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 44; rr(c, -w / 2, -size * 0.72, w, size * 1.44, 14); c.lineWidth = 9; c.strokeStyle = '#d3122a'; c.stroke();
  c.fillStyle = '#d3122a'; c.fillText(text, 0, 4); c.restore();
}

function face(c, g, m) {
  const cx = 512, ey = 770, dx = 122, ew = 48, eh = 60, look = g.look || [0, 0];
  // eyes
  for (const sx of [-1, 1]) {
    const x = cx + sx * dx, e = m.eyes;
    if (e === 'happy' || e === 'wince') {
      c.strokeStyle = INK; c.lineWidth = 15; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
      if (e === 'happy') c.arc(x, ey + 28, ew * 0.92, 1.14 * PI, 1.86 * PI);
      else { c.moveTo(x - sx * ew * 0.8, ey - 28); c.lineTo(x + sx * ew * 0.5, ey + 2); c.lineTo(x - sx * ew * 0.8, ey + 30); }
      c.stroke(); continue;
    }
    const open = e === 'wide' ? 1.3 : 1, h = eh * open, pr = e === 'wide' ? 15 : 31;
    c.save(); c.beginPath(); c.ellipse(x, ey, ew, h, 0, 0, 2 * PI); c.clip();
    c.fillStyle = '#fff'; c.fillRect(x - ew, ey - h, ew * 2, h * 2);
    const px = x + look[0] * (ew - pr * 0.7), py = ey + look[1] * (h - pr * 0.8) + 3;
    c.fillStyle = '#2f6fb5'; c.beginPath(); c.arc(px, py, pr, 0, 2 * PI); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(px, py, pr * 0.62, 0, 2 * PI); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px - pr * 0.3, py - pr * 0.34, pr * 0.28, 0, 2 * PI); c.fill();
    const lid = e === 'half' ? 0.42 : e === 'tired' ? 0.55 : e === 'angry' ? 0.3 : e === 'stern' ? 0.36 : 0, tilt = e === 'angry' ? -0.3 : e === 'stern' ? -0.24 : e === 'tired' ? 0.22 : 0;
    if (lid) { const ly = ey - h + 2 * h * lid, t = tilt * sx * 60; c.fillStyle = SKIN; c.beginPath(); c.moveTo(x - ew - 6, ey - h - 8); c.lineTo(x + ew + 6, ey - h - 8); c.lineTo(x + ew + 6, ly + t); c.lineTo(x - ew - 6, ly - t); c.closePath(); c.fill();
      c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(x - ew - 6, ly - t); c.lineTo(x + ew + 6, ly + t); c.stroke(); }
    c.restore(); c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.ellipse(x, ey, ew, h, 0, 0, 2 * PI); c.stroke();
  }
  // glasses: small round gold frames, slide down from the hat
  if (g.glasses > 0) { const gy = lerp(ey - 150, ey + 6, sat(g.glasses)); c.globalAlpha = sat(g.glasses * 2); c.strokeStyle = '#e8b63a'; c.lineWidth = 11;
    for (const sx of [-1, 1]) { c.beginPath(); c.arc(cx + sx * dx, gy, 78, 0, 2 * PI); c.stroke(); c.fillStyle = 'rgba(190,225,255,0.16)'; c.fill(); }
    c.beginPath(); c.moveTo(cx - dx + 78, gy); c.quadraticCurveTo(cx, gy - 22, cx + dx - 78, gy); c.stroke(); c.globalAlpha = 1; }
  // brows: thick white
  [-1, 1].forEach((sx, i) => { const oy = Array.isArray(m.bh) ? m.bh[i] : m.bh, tl = Array.isArray(m.bt) ? m.bt[i] : m.bt, x = cx + sx * dx, y = ey - 104 + oy;
    const p = () => { c.beginPath(); c.moveTo(x - sx * 62, y + 60 * tl); c.quadraticCurveTo(x, y - 12, x + sx * 66, y - 62 * tl + 8); };
    c.lineCap = 'round'; p(); c.strokeStyle = INK; c.lineWidth = 44; c.stroke(); p(); c.strokeStyle = FUR; c.lineWidth = 28; c.stroke(); });
}

export function drawSanta(c, W, H, g) {
  const t = g.t, m = MOODS[g.mood] || MOODS.jolly, talk = sat(g.talk || 0), red = sat(g.red || 0), card = g.card && g.card.up > 0 ? g.card : null;
  c.setTransform(1, 0, 0, 1, 0, 0); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = 1;
  // ---- workshop background
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#7a3b2a'); bg.addColorStop(1, '#4a2018'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = 0; x < W; x += 128) c.fillRect(x, 0, 6, H);                  // wood planks
  rr(c, 60, 210, 300, 330, 26); fillStroke(c, '#16264f', 12);                                                // window: snowy night
  c.save(); rr(c, 60, 210, 300, 330, 26); c.clip(); c.fillStyle = '#fff';
  for (let i = 0; i < 16; i++) { const x = 60 + (i * 83 + 40 * sin(t * 0.7 + i)) % 300, y = 210 + (i * 57 + t * 46 * (1 + (i % 3) * 0.3)) % 330; c.beginPath(); c.arc(x, y, 5 + (i % 3) * 2, 0, 2 * PI); c.fill(); }
  c.beginPath(); c.ellipse(210, 560, 220, 46, 0, 0, 2 * PI); c.fill(); c.restore();
  c.strokeStyle = '#8a5a34'; c.lineWidth = 12; c.beginPath(); c.moveTo(210, 210); c.lineTo(210, 540); c.moveTo(60, 375); c.lineTo(360, 375); c.stroke();
  rr(c, 650, 430, 340, 26, 8); fillStroke(c, '#8a5a34', 8);                                                 // shelf with toys
  rr(c, 690, 330, 90, 100, 12); fillStroke(c, '#3f8fe8', 8); rr(c, 690, 368, 90, 20, 0); c.fillStyle = '#ffd23a'; c.fill();
  c.beginPath(); c.arc(860, 380, 50, 0, 2 * PI); fillStroke(c, '#f2c230', 8); c.beginPath(); c.arc(860, 380, 50, -0.6, 0.9); c.lineTo(860, 380); c.closePath(); c.fillStyle = '#e33b3b'; c.fill();
  const cols = ['#ff4a4a', '#ffd23a', '#4aa8ff', '#5dff8a', '#ff7fd0'];                                       // string lights
  c.strokeStyle = '#2a1d1a'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 170); c.quadraticCurveTo(512, 250, 1024, 170); c.stroke();
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, x = u * 1024, y = 170 + 80 * (1 - Math.pow(2 * u - 1, 2)) * 0.5 + 14, a = 0.65 + 0.35 * sin(t * 2.6 + i * 1.7);
    c.globalAlpha = a; c.fillStyle = cols[i % 5]; c.beginPath(); c.arc(x, y, 15, 0, 2 * PI); c.fill(); } c.globalAlpha = 1;

  // ---- Santa (leans in / zooms; moves up when he holds the list)
  const bob = 10 * sin(t * 2.1) + (g.laugh || 0) * 26 * Math.abs(sin(t * 15)), lean = sat(g.lean || 0), zoom = sat(g.zoom || 0), up = card ? sat(card.up) : 0;
  c.save();
  const sc = (1 + 0.16 * lean) * lerp(1, 3.5, zoom) * lerp(1, 0.86, up);
  c.translate(512, lerp(lerp(800, 770, zoom), 560, up)); c.scale(sc, sc); c.translate(-512, -lerp(800, 770, zoom) + bob * (1 - zoom));
  c.rotate(0.03 * sin(t * 1.3) + (g.tilt || 0));
  // coat
  rr(c, 60, 1160, 904, 800, 150); fillStroke(c, RED, 10);
  rr(c, 452, 1160, 120, 800, 20); fillStroke(c, FUR, 8);
  // hat cone behind the head
  c.beginPath(); c.moveTo(260, 600); c.quadraticCurveTo(380, 250, 700, 300); c.quadraticCurveTo(900, 330, 880, 520); c.quadraticCurveTo(800, 470, 760, 600); c.closePath(); fillStroke(c, RED, 10);
  c.beginPath(); c.arc(882, 548 + 8 * sin(t * 4), 58, 0, 2 * PI); fillStroke(c, FUR, 9);
  // head
  rr(c, 252, 560, 520, 470, 96); fillStroke(c, SKIN, 10);
  for (const sx of [-1, 1]) { const gr = c.createRadialGradient(512 + sx * 196, 880, 6, 512 + sx * 196, 880, 76); gr.addColorStop(0, 'rgba(255,90,100,0.6)'); gr.addColorStop(1, 'rgba(255,90,100,0)'); c.fillStyle = gr; c.fillRect(512 + sx * 196 - 80, 800, 160, 160); }
  if (g.mood === 'ew') { c.fillStyle = 'rgba(120,190,90,0.38)'; rr(c, 252, 560, 520, 470, 96); c.fill(); }
  // beard: one cloud
  cloud(c, [[250, 930, 78], [774, 930, 78], [282, 1040, 96], [742, 1040, 96], [350, 1150, 104], [674, 1150, 104], [440, 1232, 104], [584, 1232, 104], [512, 1270, 96], [512, 1100, 170]], FUR, 9);
  c.fillStyle = FURSH; for (const [x, y, r] of [[380, 1180, 30], [640, 1160, 26], [512, 1290, 34]]) { c.beginPath(); c.arc(x, y, r, 0.1 * PI, 0.9 * PI); c.fill(); }
  // mouth (under the moustache), follows the voice
  const my = 978;
  if (m.mouth === 'tongue') { c.beginPath(); c.ellipse(512, my + 8, 74, 48, 0, 0, 2 * PI); fillStroke(c, '#6b1f2a', 9); rr(c, 474, my + 6, 76, 112 + 16 * sin(t * 20), 36); fillStroke(c, '#ff7d8e', 8); }
  else if (m.mouth === 'shout' || talk > 0.08) { const o = m.mouth === 'shout' ? Math.max(talk, 0.7) : talk, w = 50 + 34 * o, h = 12 + 58 * o;
    c.save(); c.beginPath(); c.ellipse(512, my, w, h, 0, 0, 2 * PI); c.fillStyle = '#6b1f2a'; c.fill(); c.clip(); c.fillStyle = '#ff7d8e'; c.beginPath(); c.ellipse(512, my + h * 0.8, w * 0.6, h * 0.55, 0, 0, 2 * PI); c.fill(); c.restore();
    c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.ellipse(512, my, w, h, 0, 0, 2 * PI); c.stroke(); }
  // moustache + nose
  const mu = m.mouth === 'smile' ? -0.16 : m.mouth === 'flat' ? 0.1 : 0.2;
  for (const sx of [-1, 1]) { c.save(); c.translate(512 + sx * 92, 928); c.rotate(sx * mu); c.beginPath(); c.ellipse(0, 0, 112, 46, 0, 0, 2 * PI); fillStroke(c, FUR, 9); c.restore(); }
  c.fillStyle = FUR; c.beginPath(); c.ellipse(512, 930, 60, 36, 0, 0, 2 * PI); c.fill();
  c.beginPath(); c.arc(512, 880, 50, 0, 2 * PI); fillStroke(c, '#f29a8a', 9); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(497, 864, 13, 0, 2 * PI); c.fill();
  face(c, g, m);
  // hat brim over the forehead
  rr(c, 222, 540, 580, 104, 52); fillStroke(c, FUR, 10);
  if (g.sweat) { c.fillStyle = '#8fd4ff'; c.strokeStyle = '#4aa3df'; c.lineWidth = 6; const x = 800, y = 700; c.beginPath(); c.moveTo(x, y - 44); c.quadraticCurveTo(x + 34, y + 8, x, y + 28); c.quadraticCurveTo(x - 34, y + 8, x, y - 44); c.fill(); c.stroke(); }
  // hands
  if (g.wave > 0) mitten(c, 900, lerp(1500, 1110, sat(g.wave)), 0.25 + 0.4 * sin(t * 13), 1.1);
  if (g.palm > 0) mitten(c, lerp(900, 640, sat(g.palm)), lerp(1500, 800, sat(g.palm)), -0.5, 1.5);          // facepalm over one eye
  const cn = g.cane;
  if (cn && cn.show > 0 && !(cn.fling >= 1)) {
    const lick = sat(cn.lick || 0), drop = sat(cn.drop || 0), fl = sat(cn.fling || 0);
    const x = lerp(lerp(150, 372, lick), 170, drop) - 700 * fl, y = lerp(lerp(lerp(1700, 1240, sat(cn.show)), 1130, lick), 1330, drop) - 500 * fl + 900 * fl * fl, rot = lerp(lerp(-0.35, 0.5, lick), -0.2, drop) - 9 * fl;
    caneShape(c, x, y, rot, 1.15, cn.wet ?? 1);
    if (fl <= 0) mitten(c, x - 24 * cos(rot), y + 190, rot, 1.05);
  }
  c.restore();

  // ---- ominous tint
  if (red > 0) { const v = c.createRadialGradient(512, 800, 200, 512, 800, 1100); v.addColorStop(0, `rgba(160,0,0,${0.12 * red})`); v.addColorStop(1, `rgba(40,0,0,${0.85 * red})`); c.fillStyle = v; c.fillRect(0, 0, W, H); }

  // ---- the list he holds up (parchment)
  if (card) {
    const y0 = lerp(H + 40, 650, 1 - Math.pow(1 - sat(card.up), 3)), mom = card.kind === 'mom';
    c.save(); c.translate(512, y0); c.rotate(0.02 * sin(t * 2));
    c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, -416, 14, 852, 540, 30); c.fill();
    rr(c, -430, 0, 860, 540, 30); fillStroke(c, '#f6e7bf', 10);
    c.fillStyle = '#b3122a'; c.font = 'bold 82px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(mom ? 'NAUGHTY 2025' : 'NAUGHTY LIST', 0, 78);
    c.strokeStyle = '#c9b78a'; c.lineWidth = 6; c.beginPath(); c.moveTo(-380, 140); c.lineTo(380, 140); c.stroke();
    c.textAlign = 'left'; c.fillStyle = INK;
    if (!mom) {
      [['bean', 'BEAN'], ['dottie', 'DOTTIE']].forEach(([who, name], i) => { const y = 240 + i * 190;
        kidIcon(c, -320, y - 14, 1.15, who); c.fillStyle = INK; c.font = 'bold 86px "DejaVu Sans", sans-serif'; c.fillText(name, -230, y + 6);
        stamp(c, 190, y + 8, 'NAUGHTY', card.stamps?.[i] ?? 0, i ? 0.16 : -0.2, 60); });
    } else {
      kidIcon(c, -310, 300, 1.5, 'mom'); c.font = 'bold 110px "DejaVu Sans", sans-serif'; c.fillText('MOM', -200, 262);
      c.font = 'bold 50px "DejaVu Sans", sans-serif'; c.fillStyle = '#6a5a3a'; c.fillText('ate my cookies', -200, 362);
      cookie(c, 300, 250, 70); stamp(c, 60, 456, 'COOKIE THIEF', card.stamps?.[0] ?? 0, -0.08, 62);
    }
    c.restore();
    for (const sx of [-1, 1]) mitten(c, 512 + sx * 400, y0 + 520, sx * 0.25, 1.1);
  }

  // ---- call interface
  c.fillStyle = 'rgba(10,12,22,0.72)'; c.fillRect(0, 0, W, 132);
  c.fillStyle = '#ff3b3b'; c.globalAlpha = 0.55 + 0.45 * (sin(t * 5) > 0 ? 1 : 0.3); c.beginPath(); c.arc(62, 66, 19, 0, 2 * PI); c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#fff'; c.font = 'bold 50px "DejaVu Sans", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('LIVE', 96, 70);
  c.textAlign = 'center'; c.fillText('SANTA', 512, 70);
  const secs = Math.floor(t) + 62; c.textAlign = 'right'; c.font = 'bold 44px "DejaVu Sans Mono", monospace'; c.fillText(`${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, 990, 70);
  if (!card && zoom < 0.05) {                                    // picture-in-picture: the kids
    rr(c, 770, 160, 226, 290, 26); fillStroke(c, '#27314f', 8); c.save(); rr(c, 770, 160, 226, 290, 26); c.clip();
    kidIcon(c, 838, 318, 0.92, 'dottie'); kidIcon(c, 934, 340, 0.82, 'bean'); c.restore();
  }
  c.fillStyle = 'rgba(10,12,22,0.5)'; c.fillRect(0, H - 190, W, 190);
  c.beginPath(); c.arc(512, H - 96, 62, 0, 2 * PI); c.fillStyle = '#ff3b3b'; c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.arc(512, H - 66, 46, 1.2 * PI, 1.8 * PI); c.stroke();
  for (const sx of [-1, 1]) { c.beginPath(); c.arc(512 + sx * 210, H - 96, 50, 0, 2 * PI); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fill(); }
}
