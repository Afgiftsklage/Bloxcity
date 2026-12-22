// 2D canvas face decal, wrapped onto the front of the cylinder head.
// Swappable parts: eyes, brows, mouth (+ pupils "look", blush, sweat, frosting smear).
import * as THREE from 'three';
import { clamp } from './util.js';

export const FACE_W = 1024, FACE_H = 512;
const INK = '#2a1d1a';

// eyes: open = sclera height factor, lid = top-lid coverage 0..1, pupil = pupil size factor
const EYES = {
  open:   { open: 1.0, lid: 0.0, pupil: 1.0 },
  wide:   { open: 1.25, lid: 0.0, pupil: 0.62 },
  shock:  { open: 1.35, lid: 0.0, pupil: 0.42 },
  half:   { open: 1.0, lid: 0.45, pupil: 1.0 },
  squint: { open: 0.55, lid: 0.3, pupil: 1.0, lower: 0.25 },
  sad:    { open: 1.0, lid: 0.25, pupil: 1.05, tilt: 0.28 },
  angry:  { open: 0.95, lid: 0.3, pupil: 0.9, tilt: -0.3 },
  closed: { arc: 'down' },
  happy:  { arc: 'up' },
  wince:  { arc: 'wince' },
  smug:   { open: 0.95, lid: 0.4, pupil: 1.0, tilt: 0.1, lower: 0.16 },      // self-satisfied: heavy lids, cheeks pushed up
  glare:  { open: 0.8, lid: 0.34, pupil: 0.72, tilt: -0.34, lower: 0.18 },   // angrier than 'angry'
  teary:  { open: 1.12, lid: 0.1, pupil: 1.32, tilt: 0.24, gloss: 1 },       // big wet puppy eyes
  sparkle: { open: 1.22, lid: 0, pupil: 1.42, gloss: 1 },                    // delighted, in love with it
  sleepy: { open: 0.9, lid: 0.66, pupil: 1.0, tilt: 0.12 },
};
// brows: [height offset px (negative = higher), tilt (positive = inner end down = angry)]
const BROWS = {
  none: null, neutral: [0, 0], raised: [-26, -0.05], angry: [22, 0.42], worried: [-12, -0.42], sad: [-4, -0.3],
  skeptic: [[-30, -0.1], [18, 0.3]],          // left brow up, right brow down (viewer's left/right)
  furious: [34, 0.6], pleading: [-22, -0.62], surprised: [-36, -0.14], smug: [[-24, -0.02], [2, 0.12]],
};
// mouths as numbers, so any two can blend and every one can talk with its emotion still on it:
// w half width, h half opening, c curve (+ = corners up), s skew (+ = the viewer's right corner up), t teeth 0..1, g clenched, z wobble, y offset
const MOUTHS = {
  smile: { w: 52, h: 0, c: 27 }, smirk: { w: 55, h: 0, c: 17, s: 16 }, frown: { w: 50, h: 0, c: -25 }, flat: { w: 40, h: 0, c: 0 }, whisper: { w: 34, h: 0, c: 3 },
  o: { w: 27, h: 31, c: 0 }, scream: { w: 58, h: 60, c: 0 }, grin: { w: 84, h: 25, c: 40, t: 1 }, teeth: { w: 78, h: 23, c: 14, t: 1, g: 1 }, wobble: { w: 66, h: 0, c: -6, z: 1 },
  gasp: { w: 36, h: 58, c: -4 }, laugh: { w: 80, h: 40, c: 42, t: 0.3, y: -16 }, grimace: { w: 74, h: 21, c: -20, t: 1, g: 1 }, pout: { w: 27, h: 0, c: -17, y: -4 }, sneer: { w: 54, h: 9, c: -10, s: 15, t: 0.8 },
  chew: { w: 47, h: 14, c: 0 }, puff: { w: 22, h: 0, c: -10 },
};
// whole-face presets: expr: { mood: 'smug' } (any field next to it wins)
export const MOODS = {
  happy: { eyes: 'open', brows: 'raised', mouth: 'smile' }, joy: { eyes: 'happy', brows: 'raised', mouth: 'laugh' }, smug: { eyes: 'smug', brows: 'smug', mouth: 'smirk' }, love: { eyes: 'sparkle', brows: 'raised', mouth: 'smile', blush: 0.7 },
  shock: { eyes: 'shock', brows: 'surprised', mouth: 'gasp' }, scared: { eyes: 'wide', brows: 'pleading', mouth: 'grimace', sweat: true }, guilty: { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true }, furious: { eyes: 'glare', brows: 'furious', mouth: 'grimace' },
  cross: { eyes: 'angry', brows: 'angry', mouth: 'frown' }, suspicious: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' }, bored: { eyes: 'half', brows: 'neutral', mouth: 'flat' }, sad: { eyes: 'sad', brows: 'sad', mouth: 'frown' },
  pleading: { eyes: 'teary', brows: 'pleading', mouth: 'pout' }, crying: { eyes: 'teary', brows: 'pleading', mouth: 'wobble', tears: 1 }, disgust: { eyes: 'squint', brows: 'angry', mouth: 'sneer' }, sleepy: { eyes: 'sleepy', brows: 'worried', mouth: 'flat' },
};

const NUM = ['eo', 'lid', 'pupil', 'tilt', 'lower', 'shut', 'gloss', 'bL', 'btL', 'bR', 'btR', 'mw', 'mh', 'mc', 'ms', 'mt', 'mg', 'mz', 'my', 'blush', 'tears', 'talk'];
// a face state (words) -> numbers. Unknown fields (frosting, choc, sauce, sweat) ride along unchanged.
export function faceParams(st0 = {}) {
  const { mood, ...own } = st0, st = { ...(MOODS[mood] ?? {}), ...own }, e = EYES[st.eyes] || EYES.open, m = MOUTHS[st.mouth] || MOUTHS.smile;
  let b = st.brows === undefined ? BROWS.neutral : BROWS[st.brows]; const none = st.brows === 'none' || b == null; b = none ? [0, 0] : b; if (!Array.isArray(b[0])) b = [b, b];
  return { eo: e.open ?? 1, lid: e.lid ?? 0, pupil: e.pupil ?? 1, tilt: e.tilt ?? 0, lower: e.lower ?? 0, shut: e.arc || st.blink ? 1 : 0, arc: e.arc ?? 'down', gloss: e.gloss ?? 0,
    bL: b[0][0], btL: b[0][1], bR: b[1][0], btR: b[1][1], noBrow: none,
    mw: m.w, mh: m.h, mc: m.c, ms: m.s ?? 0, mt: m.t ?? 0, mg: m.g ?? 0, mz: m.z ?? 0, my: m.y ?? 0, mouth: st.mouth ?? 'smile', talk: st.mouth === 'whisper' ? 0.62 : 1,
    blush: st.blush ?? 0, tears: st.tears ?? 0, sweat: !!st.sweat, frosting: !!st.frosting, choc: st.choc ?? 0, sauce: st.sauce ?? 0,
    lookX: st.look?.[0] ?? 0, lookY: st.look?.[1] ?? 0, open: st.open ?? 0, vw: 0.72 + 0.5 * (st.vis ?? 0.5), vh: 1.18 - 0.3 * (st.vis ?? 0.5), vis: st.vis ?? 0.5, round: 0, word: 0, brow: 0, speaking: false, t: 0 };
}
// weighted mix of several faces; what can't blend (the arc shape, a sweat drop, sauce) comes from `cur`
export function mixParams(list, cur) {
  const o = { ...cur }; for (const k of NUM) o[k] = list.reduce((a, [p, w]) => a + p[k] * w, 0);
  if (!(cur.shut > 0.5)) { const c = list.find(([p]) => p.shut > 0.5); if (c) o.arc = c[0].arc; }
  o.shut = clamp(o.shut, 0, 1); o.mh = Math.max(0, o.mh); o.mt = clamp(o.mt, 0, 1); return o;
}
export const lerpParams = (a, b, k) => { k = clamp(k, 0, 1); if (!k) return a; const o = { ...(k > 0.5 ? b : a), open: a.open, frosting: a.frosting, choc: a.choc, sauce: a.sauce, sweat: a.sweat || (k > 0.5 && b.sweat) }; for (const n of NUM) o[n] = a[n] + (b[n] - a[n]) * k; if (b.shut > 0.5) o.arc = b.arc; return o; };

export class Face {
  // cylinder head: new Face(skin, headR, y0, height)      box head: new Face(skin, { type: 'box', w, d, y0, height })
  constructor(skin, headR, y0, height, arc = 62) {
    const flat = typeof headR === 'object' ? headR : null;
    this.skin = skin; this.H = flat ? Math.round(FACE_W * flat.height / flat.w) : FACE_H;
    this.canvas = document.createElement('canvas'); this.canvas.width = FACE_W; this.canvas.height = this.H;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    let geo;
    if (flat) { geo = new THREE.PlaneGeometry(flat.w, flat.height); geo.translate(0, 0, flat.d / 2 + 0.0018); y0 = flat.y0; height = flat.height; }
    else { const a = arc * Math.PI / 180; geo = new THREE.CylinderGeometry(headR + 0.0025, headR + 0.0025, height, 48, 1, true, -a, 2 * a);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }   // un-mirror
    this.mat = new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, roughness: 0.6, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.position.y = y0 + height / 2; this.mesh.renderOrder = 2; this.mesh.name = 'FaceDecal';
    this.key = ''; this.state = {};
  }
  // state: { eyes, brows, mouth, mood, open (0..1 talk openness), look:[x,y] (-1..1), blush, sweat, tears, frosting, choc, sauce, blink }
  set(st) { this.setParams(faceParams(st)); }
  setParams(P) {                                            // numbers from faceParams / mixParams (acting.js), drawn as they are
    const r = (x, n) => Math.round(x * n) / n, s = { ...P, lookX: r(P.lookX, 40), lookY: r(P.lookY, 40), open: r(clamp(P.open, 0, 1), 24), vw: r(P.vw, 24), vh: r(P.vh, 24), brow: r(P.brow, 1), t: P.tears > 0 ? r(P.t, 30) : 0 };
    for (const k of NUM) s[k] = r(s[k], 200);
    s.look = [s.lookX, s.lookY]; const key = JSON.stringify(s);
    if (key === this.key) return;
    this.key = key; this.state = s; this.draw(s); this.tex.needsUpdate = true;
  }
  draw(s) {
    const c = this.ctx, cx = FACE_W / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, FACE_W, this.H);
    c.translate(0, (this.H - FACE_H) / 2); c.translate(cx, 270); c.scale(1.22, 1.22); c.translate(-cx, -270);      // big, readable features
    c.lineCap = 'round'; c.lineJoin = 'round';
    const eyeY = 205, dx = 128, ew = 54, eh = 70;
    if (s.blush > 0) for (const sx of [-1, 1]) {
      const g = c.createRadialGradient(cx + sx * 215, 318, 4, cx + sx * 215, 318, 62);
      g.addColorStop(0, `rgba(255,95,110,${0.55 * s.blush})`); g.addColorStop(1, 'rgba(255,95,110,0)');
      c.fillStyle = g; c.fillRect(cx + sx * 215 - 70, 248, 140, 140);
    }
    for (const sx of [-1, 1]) {
      const x = cx + sx * dx;
      if (s.shut > 0.8) {
        c.strokeStyle = INK; c.lineWidth = 15; c.beginPath();
        if (s.arc === 'down') c.arc(x, eyeY - 6, ew * 0.82, 0.12 * Math.PI, 0.88 * Math.PI);
        else if (s.arc === 'up') c.arc(x, eyeY + 30, ew * 0.9, 1.14 * Math.PI, 1.86 * Math.PI);
        else { c.moveTo(x - sx * ew * 0.8, eyeY - 26); c.lineTo(x + sx * ew * 0.5, eyeY + 4); c.lineTo(x - sx * ew * 0.8, eyeY + 30); }
        c.stroke(); continue;
      }
      // closing: both lids come down over the ball (a blink reads as lids, not as an eye that shrinks)
      const h = eh * s.eo, lid = 1 - (1 - s.lid) * (1 - s.shut), lower = s.lower + (1 - s.lower) * s.shut * 0.3, tilt = s.tilt * (1 - s.shut);
      c.save(); c.beginPath(); c.ellipse(x, eyeY, ew, h, 0, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#fff'; c.fillRect(x - ew, eyeY - h, ew * 2, h * 2);
      const pr = 34 * s.pupil, px = x + s.look[0] * (ew - pr * 0.75), py = eyeY + s.look[1] * (h - pr * 0.8) + 4;
      c.fillStyle = INK; c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px - pr * 0.32, py - pr * 0.36, pr * 0.3, 0, Math.PI * 2); c.fill();
      if (s.gloss > 0.02) { c.globalAlpha = clamp(s.gloss, 0, 1); c.beginPath(); c.arc(px + pr * 0.38, py + pr * 0.34, pr * 0.17, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(px - pr * 0.05, py + pr * 0.62, pr * 0.1, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(150,215,255,0.55)'; c.beginPath(); c.ellipse(x, eyeY + h, ew, h * 0.3, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
      if (lower > 0.01) { const ly = eyeY + h - 2 * h * lower; c.fillStyle = this.skin; c.beginPath(); c.moveTo(x - ew - 6, ly + 8); c.quadraticCurveTo(x, ly - 10, x + ew + 6, ly + 8); c.lineTo(x + ew + 6, eyeY + h + 9); c.lineTo(x - ew - 6, eyeY + h + 9); c.closePath(); c.fill(); if (s.lower > 0.05) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x - ew - 6, ly + 8); c.quadraticCurveTo(x, ly - 10, x + ew + 6, ly + 8); c.stroke(); } }
      if (lid > 0.01 || Math.abs(tilt) > 0.01) {                               // skin-coloured upper lid
        c.fillStyle = this.skin; c.beginPath();
        const ly = eyeY - h + 2 * h * lid, t = tilt * sx * 60;                 // tilt + = outer end down (sad), - = inner end down (angry)
        c.moveTo(x - ew - 6, eyeY - h - 8); c.lineTo(x + ew + 6, eyeY - h - 8); c.lineTo(x + ew + 6, ly + t); c.lineTo(x - ew - 6, ly - t); c.closePath(); c.fill();
        c.strokeStyle = INK; c.lineWidth = 9 + 4 * s.shut; c.beginPath(); c.moveTo(x - ew - 6, ly - t); c.lineTo(x + ew + 6, ly + t); c.stroke();
      }
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.ellipse(x, eyeY, ew, h, 0, 0, Math.PI * 2); c.stroke();
    }
    if (!s.noBrow) [-1, 1].forEach((sx, i) => {
      const oy = Math.max(-39, (i ? s.bR : s.bL) - s.brow), tilt = i ? s.btR : s.btL, x = cx + sx * dx, y = eyeY - 104 + oy;
      c.strokeStyle = INK; c.lineWidth = 17; c.beginPath();
      c.moveTo(x - sx * 54, y + 54 * tilt); c.quadraticCurveTo(x, y - 9 - 7 * Math.abs(tilt), x + sx * 58, y - 58 * tilt + 6); c.stroke();
    });
    if (s.tears > 0) for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) {          // tears roll down the cheeks
      const u = (s.t * 0.9 + i * 0.5 + (sx > 0 ? 0.23 : 0)) % 1, x = cx + sx * (dx + 34 + 16 * u), y = eyeY + 62 + 190 * u * u, r = 15 * Math.min(1, u * 5) * (0.7 + 0.3 * s.tears);
      c.globalAlpha = Math.min(1, s.tears) * (1 - Math.max(0, u - 0.85) / 0.15); c.fillStyle = '#8fd4ff'; c.strokeStyle = '#4aa3df'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - r * 1.7); c.quadraticCurveTo(x + r * 1.5, y + r * 0.3, x, y + r); c.quadraticCurveTo(x - r * 1.5, y + r * 0.3, x, y - r * 1.7); c.fill(); c.stroke(); c.globalAlpha = 1; }
    this.mouth(c, s, cx, 372);
    if (s.sweat) { c.fillStyle = '#8fd4ff'; c.strokeStyle = '#4aa3df'; c.lineWidth = 5; const x = cx + 300, y = 120;
      c.beginPath(); c.moveTo(x, y - 34); c.quadraticCurveTo(x + 26, y + 6, x, y + 22); c.quadraticCurveTo(x - 26, y + 6, x, y - 34); c.fill(); c.stroke(); }
    if (s.frosting) {
      c.fillStyle = '#ff9ec4';
      for (const [x, y, r] of [[-150, 368, 34], [-112, 398, 26], [138, 352, 30], [170, 380, 20], [-40, 452, 22], [60, 458, 18], [-196, 334, 16]]) {
        c.beginPath(); c.arc(cx + x, y, r, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#ffd0e2'; for (const [x, y, r] of [[-158, 358, 10], [130, 344, 9]]) { c.beginPath(); c.arc(cx + x, y, r, 0, Math.PI * 2); c.fill(); }
    }
    if (s.choc > 0) {                                        // chocolate smears round the mouth and on the cheeks (dec02); choc < 1 = just a dab
      const blobs = [[-112, 396, 44], [-150, 352, 34], [118, 392, 42], [156, 350, 30], [-58, 452, 34], [64, 454, 32], [0, 470, 30], [-200, 318, 20], [206, 326, 18], [-238, 280, 12], [112, 296, 14]];
      c.fillStyle = '#5a2f17'; for (const [x, y, r] of blobs.slice(0, Math.ceil(blobs.length * Math.min(1, s.choc)))) { c.beginPath(); c.ellipse(cx + x, y, r * 1.15, r * 0.9, x * 0.01, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#8a5230'; for (const [x, y, r] of [[-122, 384, 11], [112, 380, 10], [-56, 444, 8]].slice(0, s.choc >= 1 ? 3 : 1)) { c.beginPath(); c.arc(cx + x, y, r, 0, Math.PI * 2); c.fill(); }
    }
    if (s.sauce > 0) {                                       // tomato sauce round the mouth (dec11 pizza); sauce < 1 = just a dab at the corner
      const blobs = [[-96, 410, 30], [92, 406, 28], [-40, 446, 22], [44, 448, 20], [-128, 384, 16], [128, 380, 14]];
      c.fillStyle = '#c8321e'; for (const [x, y, r] of blobs.slice(0, Math.ceil(blobs.length * Math.min(1, s.sauce)))) { c.beginPath(); c.ellipse(cx + x, y, r * 1.2, r * 0.85, x * 0.01, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#ffd25a'; for (const [x, y, r] of [[-104, 402, 7], [86, 412, 6]].slice(0, s.sauce >= 1 ? 2 : 0)) { c.beginPath(); c.arc(cx + x, y, r, 0, Math.PI * 2); c.fill(); }
    }
  }
  mouth(c, s, cx, y0) {
    const o = s.open, y = y0 + s.my;
    if (s.mouth === 'puff') return this.puff(c, o, cx, y0);
    let w = s.mw, h = s.mh, cv = s.mc, teeth = s.mt, grid = s.mg, sk = s.ms, wide = s.mw > 45 ? 1.12 : s.mw < 36 ? 0.8 : 1;
    if (s.mouth === 'chew') {                                         // closed lips that squash and stretch with the jaw, cheeks bulge (Mads 2026-12-10)
      w = 40 + 14 * o; h = 6 + 16 * o; teeth = 0;
      for (const sx of [-1, 1]) { c.fillStyle = 'rgba(255,120,110,0.22)'; c.beginPath(); c.arc(cx + sx * 120, y - 6, 44 + 12 * (1 - o), 0, Math.PI * 2); c.fill(); }
      sk = 10 * (s.vis - 0.5);
    } else if (o > 0.04 || (s.speaking && h > 12)) {
      // talking: opening = voice, width and height = the sound (letters), corners and teeth = the emotion of the resting mouth
      const k = clamp(o / 0.14, 0, 1), big = clamp((h - 26) / 30, 0, 1), tw = (39 + 27 * o + 12 * big) * wide * s.vw, th = (4 + (50 + 22 * big) * o) * s.vh * s.talk;
      const shout = s.speaking ? clamp(s.word - 2, 0, 1) * k : 0, full = s.mh;
      if (h > 12) { const rw = s.mw < 40 ? 0.9 : 0.76, rest = teeth > 0.5 ? h * 0.75 : s.mw < 40 ? 21 : s.word > 1 ? 34 : 13 + 11 * s.word; h = s.speaking ? Math.max(rest + (th - rest) * k, s.word > 1 ? 31 : 0) : h * (0.55 + 0.55 * o); w = s.speaking ? w * rw + (tw - w * rw) * k : w * (0.9 + 0.15 * o); }   // a scream closes between words too
      else { h = h + (th - h) * k; w = w + (tw - w) * k; }
      if (shout) { h = Math.max(h, shout * Math.max(full, 44) * (0.66 + 0.5 * o)); w = Math.max(w, shout * 50 * (0.85 + 0.3 * o)); }   // `CAPS!` in the caption: the whole mouth, whatever the letter
      cv = clamp(cv, -26, 30) * (1 - 0.25 * k) * (1 - 0.6 * s.round * k); const ang = clamp((s.btL + s.btR) / 2 / 0.42, -1, 1.4); if (ang > 0.3 && cv > -14) cv -= (16 - 8 * shout) * ang * k;      // an angry shout has its corners down
      teeth = teeth > 0.5 ? teeth * (1 - 0.72 * k) : Math.max(teeth, ang > 0.3 ? 0.3 * k * (1 - 0.7 * shout) : 0); if (o > 0.12) grid *= 1 - k; sk *= 1 - 0.4 * k;
    }
    // one outline for every mouth: a curved centre line, opened by h
    const N = 28, top = [], bot = [], open = h > 3.5;
    for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.3))), mid = cv * (0.5 - u * u) - sk * u + (s.mz > 0.05 ? s.mz * 13 * Math.sin(u * 9.4) * (1 + o) : 0), up = clamp(0.5 - cv / 90, 0.14, 0.86); top.push([cx + u * w, y + mid - 2 * h * e * up]); bot.push([cx + u * w, y + mid + 2 * h * e * (1 - up)]); }
    const line = (pts, move = true) => pts.forEach(([a, b], i) => i || !move ? c.lineTo(a, b) : c.moveTo(a, b));
    c.strokeStyle = INK; c.beginPath();
    if (!open) { c.lineWidth = 13; line(top.map((p, i) => [p[0], (p[1] + bot[i][1]) / 2])); c.stroke(); return; }
    const outline = () => { c.beginPath(); line(top); line([...bot].reverse(), false); c.closePath(); };
    outline(); c.save(); c.fillStyle = '#6b1f2a'; c.fill(); c.clip();
    if (h > 14 && teeth < 0.8) { const b = Math.max(...bot.map(p => p[1])); c.fillStyle = '#ff7d8e'; c.beginPath(); c.ellipse(cx, b + h * 0.1, w * 0.6, h * 0.62, 0, 0, Math.PI * 2); c.fill(); }
    const tH = teeth > 0.8 ? 2 * h + 4 : w > 30 && h > 9 ? Math.min(2 * h * 0.3, 18) * (1 - s.round) + 2 * h * teeth * 0.6 : 0;
    if (tH > 1) { c.fillStyle = '#fff'; c.beginPath(); line(top.map(p => [p[0], p[1] - 4])); line([...top].reverse().map(p => [p[0], p[1] + tH]), false); c.closePath(); c.fill(); }
    if (teeth > 0.25 && teeth <= 0.8 && h > 16) { c.fillStyle = '#fff'; c.beginPath(); line(bot.map(p => [p[0], p[1] + 4])); line([...bot].reverse().map(p => [p[0], p[1] - 2 * h * 0.2]), false); c.closePath(); c.fill(); }
    if (grid > 0.4) { c.lineWidth = 6; c.beginPath(); line(top.map((p, i) => [p[0], (p[1] + bot[i][1]) / 2])); for (const t of [-0.6, -0.3, 0, 0.3, 0.6]) { const i = Math.round((t + 1) / 2 * N); c.moveTo(...top[i]); c.lineTo(...bot[i]); } c.stroke(); }
    c.restore(); outline(); c.lineWidth = 11; c.stroke();
  }
  puff(c, o, cx, y) {                                                 // cheeks full of air, lips pressed (holding breath, dec02c); open = how hard
    c.strokeStyle = INK; const r = 66 + 10 * o;
    for (const sx of [-1, 1]) {
      const x = cx + sx * 150, g = c.createRadialGradient(x, y - 14, 6, x, y - 14, r);
      g.addColorStop(0, 'rgba(255,110,110,0.32)'); g.addColorStop(1, 'rgba(255,110,110,0.04)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y - 14, r, 0, Math.PI * 2); c.fill();
      c.lineWidth = 8; c.beginPath(); c.arc(x, y - 14, r, sx > 0 ? -0.4 * Math.PI : 0.6 * Math.PI, sx > 0 ? 0.4 * Math.PI : 1.4 * Math.PI); c.stroke();
    }
    c.lineWidth = 12; c.beginPath(); c.moveTo(cx - 22, y + 10); c.quadraticCurveTo(cx, y - 8, cx + 22, y + 10); c.stroke();
  }
}
