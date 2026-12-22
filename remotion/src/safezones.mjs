// Platform UI safe zones (one source for every overlay). YouTube Shorts and Instagram Reels draw their own buttons and text over the video:
// about the top 10 %, the bottom 20 % and a strip of 15 % on the right (like / comment / share). Nothing we draw may enter those.
// Pure (no React, no DOM): Episode.tsx, Root.tsx and tools/check-graphics.mjs share it.
export const FRAME = { w: 1080, h: 1920 }, FRAME_WIDE = { w: 1920, h: 1080 };
export const SAFE = { left: 0.04, right: 0.85, top: 0.10, bottom: 0.80 };                 // 9:16, fractions of the frame
export const SAFE_WIDE = { left: 0.04, right: 0.96, top: 0.05, bottom: 0.95 };            // 16:9 long-form: only the player edge
export const safeRect = wide => { const F = wide ? FRAME_WIDE : FRAME, S = wide ? SAFE_WIDE : SAFE; return { l: S.left * F.w, r: S.right * F.w, t: S.top * F.h, b: S.bottom * F.h }; };
export const SAFE_CX = (SAFE.left + SAFE.right) / 2 * 100;                                // % x of the middle of the safe area (cards sit here, not at 50 %)

// Fredoka Bold advance widths (1/1000 em, ASCII 32-126), measured in Chromium. Lets us know a text's size before anything is drawn.
const ASC = [235, 248, 399, 697, 442, 779, 696, 193, 357, 357, 468, 490, 223, 403, 220, 489, 565, 379, 566, 565, 551, 493, 521, 522, 541, 521, 221, 220, 583, 445, 583, 476, 844, 711, 609, 631, 655, 603, 613, 719, 650, 239, 531, 597, 569, 809, 670, 721, 595, 782, 604, 542, 640, 675, 728, 947, 689, 638, 598, 324, 491, 324, 489, 768, 448, 557, 554, 503, 554, 535, 419, 546, 563, 251, 234, 512, 311, 791, 566, 558, 541, 543, 432, 457, 429, 568, 577, 737, 538, 576, 545, 354, 202, 354, 556];
const EXTRA = { '…': 803, '—': 665, '–': 542, '’': 220, '‘': 220, '“': 448, '”': 448, '→': 1000, '€': 569, '°': 379, 'æ': 846, '×': 485 };
export function textWidth(text, size, letterSpacing = 0) {
  let w = 0, n = 0;
  for (const ch of String(text)) { const c = ch.codePointAt(0); if (c === 0xfe0f || c === 0x200d) continue; n++; w += c >= 32 && c < 127 ? ASC[c - 32] : EXTRA[ch] ?? (c > 0x2190 ? 1248 : 570); }
  return w / 1000 * size + n * letterSpacing;
}
export const box = (cx, cy, w, h) => ({ l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 });
// what part of a box is outside the safe area: [] = fine, else e.g. ['right UI strip by 47 px']
export function outside(b, wide = false) {
  const S = safeRect(wide), out = [], d = (v, s) => { if (v > 1) out.push(`${s} by ${Math.round(v)} px`); };
  d(S.t - b.t, wide ? 'top edge' : 'top UI zone'); d(b.b - S.b, wide ? 'bottom edge' : 'bottom UI zone'); d(S.l - b.l, 'left edge'); d(b.r - S.r, wide ? 'right edge' : 'right UI strip'); return out;
}
export const overlap = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2;
