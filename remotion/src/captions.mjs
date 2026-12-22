// Caption timing + emphasis. Pure (no React, no DOM), so Episode.tsx, tools/check-graphics.mjs and tests share one implementation.
//
// Timing. Every word pops on its own sound. When two words are spoken closer together than a viewer can read (kg: 65 of 423 words were up for
// 2-3 frames, and the old pop needed 3 frames to reach full size, so they were never readable), the words around them share the squeeze:
// the smallest possible shifts that give every word MIN frames (least squares with a minimum gap = isotonic regression), never more than MAX_SHIFT.
export const TIMING = { min: 5, maxShift: 3, holdMs: 250, minHoldMs: 160 };
const even = (on, min, w) => {                               // smallest shifts (least squares) that leave at least `min` frames between words
  const st = [], out = [];
  on.forEach((o, i) => { let b = { v: o - i * min, n: 1, w: w[i] }; while (st.length && st.at(-1).v >= b.v) { const a = st.pop(); b = { v: (a.v * a.w + b.v * b.w) / (a.w + b.w), n: a.n + b.n, w: a.w + b.w }; } st.push(b); });
  let i = 0; for (const b of st) for (let k = 0; k < b.n; k++, i++) out.push(Math.round(b.v) + i * min);
  return out;
};
export function schedule(captions, fps, total = Infinity, T = TIMING, key = []) {                 // key[i] true = a key word: it stays on its sound and the small words around it move
  const n = captions.length, on = captions.map(c => Math.round(c.startMs / 1000 * fps)), from = [...on];
  for (let i = 0, j; i < n; i = j + 1) {                  // per run of fast words, so one fast phrase never moves the rest of the video
    j = i; while (j + 1 < n && on[j + 1] - on[j] < T.min * 2) j++;
    if (j === i) continue;
    const sub = on.slice(i, j + 1), wt = sub.map((_, k) => key[i + k] ? 12 : 1), lo = i ? from[i - 1] + 2 : 0, hi = j + 1 < n ? on[j + 1] : Infinity;
    // longest minimum that stays within maxShift; the last tries allow a bigger shift (several words with the SAME start time in words.json)
    for (const [min, shift] of [...Array.from({ length: T.min - 2 }, (_, k) => [T.min - k, T.maxShift]), [4, 6], [3, 6], [2, 9]]) {
      const s = even(sub, min, wt);
      if (s.every((x, k) => Math.abs(x - sub[k]) <= shift) && s[0] >= Math.min(lo + min - 2, sub[0]) && s.at(-1) + min <= hi) { s.forEach((x, k) => { from[i + k] = x; }); break; }
    }
  }
  return captions.map((c, k) => {
    const off = Math.round((Math.max(c.endMs, c.startMs + T.minHoldMs) + T.holdMs) / 1000 * fps);   // a word leaves shortly after it was spoken: silent beats stay caption-free
    return { from: from[k], onset: on[k], dur: Math.max(2, Math.min(k + 1 < n ? from[k + 1] : Infinity, off, total) - from[k]) };
  });
}

// Pop curves: scale per frame, then the word stands still at 1. Frame 0 is already readable (the old spring started at 45 % size and took 3 frames).
export const POP = { word: [0.84, 1.07, 1.03, 1], soft: [0.94, 1, 1], key: [0.8, 1.16, 1.09, 1.02, 1], shout: [0.86, 1.2, 1.12, 1.04, 0.99, 1] };
export const popAt = (curve, f) => (POP[curve] ?? POP.word)[Math.min(f, (POP[curve] ?? POP.word).length - 1)];
// a shout rattles for a third of a second, then stands still: [x px, y px, degrees]
export const shake = f => { const k = Math.max(0, 1 - f / 10); return k ? [Math.sin(f * 2.4) * 13 * k, Math.cos(f * 3.1) * 7 * k, Math.sin(f * 2.4 + 0.8) * 3.2 * k] : [0, 0, 0]; };

// Emphasis. One word per sentence carries the line; it gets colour + size, the rest stays white.
//   script.json line: "key": "star"  |  "key": ["star", "gold"]  |  "key": { "star": "shout", "gone": "blue" }  |  "key": false (none)
//   no "key": numbers in digits ("200") and the words written in CAPS in the caption (our scripts already do that), at most two runs per sentence so it stays special.
//   TTS tags set the voice of the line: [whispers] = small and soft, [shouting] / [angry] / a CAPS word with "!" = red and rattling.
export const EMPH = {
  gold: { color: '#ffd23c', scale: 1.24, pop: 'key' }, shout: { color: '#ff4d38', scale: 1.3, pop: 'shout', shake: true }, blue: { color: '#6fd6ff', scale: 1.2, pop: 'key' },
  green: { color: '#7bef7a', scale: 1.22, pop: 'key' }, pink: { color: '#ff8fd0', scale: 1.22, pop: 'key' }, white: { color: '#ffffff', scale: 1.24, pop: 'key' },
};
const NOT_LOUD = new Set(['I', 'A', 'TV', 'OK', 'DJ', 'AM', 'PM', 'PC', 'UFO', 'CEO', 'DIY', 'VIP']);
export const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const isCaps = w => { const l = w.replace(/[^\p{L}]/gu, ''); return l.length > 0 && l === l.toUpperCase() && l !== l.toLowerCase() && !NOT_LOUD.has(l); };
export function emphasis(captions, lines = []) {
  const byId = Object.fromEntries(lines.map(l => [l.id, l])), out = captions.map(() => ({ kind: null, soft: false })), groups = [];
  captions.forEach((c, i) => { const g = groups.at(-1); if (g && g.id === c.line && captions[i - 1].startMs <= c.startMs) g.ix.push(i); else groups.push({ id: c.line, ix: [i] }); });
  for (const g of groups) {
    const L = byId[g.id] ?? {}, tts = (L.tts ?? '').toLowerCase(), soft = /\[[^\]]*(whisper|quietly|small voice|softly)/.test(tts), loud = /\[[^\]]*(shout|scream|yell|furious|outraged|angry)/.test(tts);
    if (soft) for (const i of g.ix) out[i].soft = true;
    const auto = w => (!soft && isCaps(w) && (/!/.test(w) || (loud && !/\.$/.test(w)))) ? 'shout' : 'gold';
    if (L.key === false) continue;
    if (L.key) {
      const map = typeof L.key === 'object' && !Array.isArray(L.key) ? L.key : Object.fromEntries([].concat(L.key).map(k => [k, null])), want = new Map();
      for (const [k, kind] of Object.entries(map)) for (const w of k.split(/\s+/)) want.set(norm(w), kind);
      const seen = new Set();
      for (const i of g.ix) { const w = norm(captions[i].text); if (want.has(w)) { seen.add(w); const kind = want.get(w) ?? auto(captions[i].text); if (!EMPH[kind]) throw new Error(`script.json line ${g.id}: unknown caption emphasis "${kind}" (use ${Object.keys(EMPH).join(', ')})`); out[i].kind = kind; } }
      for (const w of want.keys()) if (!seen.has(w)) throw new Error(`script.json line ${g.id}: key word "${w}" is not in the spoken line`);
      continue;
    }
    let run = [], runs = []; const flush = () => { if (run.length) runs.push(run); run = []; }, sentence = () => { flush(); for (const r of runs.slice(-2)) if (r.length <= 4) for (const i of r) out[i].kind = auto(captions[i].text); runs = []; };
    for (const i of g.ix) { const w = captions[i].text; if (isCaps(w) || /^\W*\d[\d,.]+\W*$/.test(w)) run.push(i); else flush();  if (/[.?!…]["”']?$/.test(w)) sentence(); }
    sentence();
  }
  return out;
}
