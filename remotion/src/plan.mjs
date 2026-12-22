// The overlay plan of an episode: every word, badge, card and end line with its frames and its box on screen, decided before anything is drawn.
// Pure (no React, no DOM). Root.tsx builds it once from timeline.json + script.json and stops the render when it has problems;
// tools/check-graphics.mjs prints the same thing in a second, without a render.
import { schedule, emphasis, EMPH, norm } from './captions.mjs';
import { FRAME, FRAME_WIDE, SAFE, SAFE_CX, box, outside, overlap, safeRect, textWidth } from './safezones.mjs';

// Episodes finished before the graphics upgrade (Dec 2026) keep their look; everything newer gets version 2 without asking.
// Any of these opts in with  "graphics": 2  in script.json (no retime needed). A new episode can go back with "graphics": 1.
const FINISHED = new Set(['cardtest', 'onescene', 'hour', 'kg', 'dec02', 'dec02b', 'dec02c', 'dec03', 'dec08', 'dec09', 'dec09b', 'dec11', 'dec12', 'dec14', 'dec18', 'dec18b', 'dec24',
  ...Array.from({ length: 9 }, (_, i) => `ep0${i + 1}`), 'sp01', 'sp02', 'sp03', 'sp04',
  'three', 'dec17', 'dec23', 'dec24b', 'dec25', 'noon', 'upnoon']);      // delivered from other branches before the upgrade reached main
export const graphicsVersion = (timeline, script = {}) => script.graphics?.version ?? (typeof script.graphics === 'number' ? script.graphics : FINISHED.has(timeline.ep) ? 1 : 2);

export const CAPTION = { y: 0.68, fontSize: 136, stroke: 28, soft: 0.8 }, CAPTION_WIDE = { y: 0.86, fontSize: 92, stroke: 19, soft: 0.85 };
export const HUD = { x: 0.05, top: 0.157 };               // counters and timers hang under the series badge, top left
export const KIT = {                                      // default place (% of the frame) and text size per card style
  pop: { x: 50, y: 68, size: 136, min: 70 }, label: { x: SAFE_CX, y: 24, size: 56 }, bubble: { x: SAFE_CX, y: 27, size: 60 }, ticket: { x: SAFE_CX, y: 22, size: 72 },
  counter: { size: 84 }, timer: { size: 84 }, end: { x: 50, y: 69, size: 128 },
};
const STYLES = new Set([...Object.keys(KIT), 'live', 'rec']);
export const cardLines = c => String(c.text ?? '').split('\n');
export function popSize(c) { const longest = Math.max(...cardLines(c).map(l => [...l].length)); return c.size ?? Math.max(KIT.pop.min, longest > 9 ? KIT.pop.size * 9.5 / longest : KIT.pop.size); }
// "Follow for more!" -> ["Follow", "for more!"]   "Ep 5 tomorrow!" -> ["Ep 5", "tomorrow!"]
export function endParts(text) { const m = String(text).trim().match(/^((?:ep|part)\s*\d+|\S+)\s+(.+)$/i); return m ? [m[1], m[2]] : [String(text), '']; }
export const endSizes = (text, k = KIT.end.size) => { const [a, b] = endParts(text), max = 2 * (SAFE.right - 0.5) * FRAME.w - 34; return [Math.min(k, (max - 170) / textWidth(a, 1)), Math.min(k, max / Math.max(1, textWidth(b, 1)))]; };
export const counterText = v => Number(v).toLocaleString('en-US');

function cardBox(c, F) {
  const K = KIT[c.style], size = c.style === 'pop' ? popSize(c) : c.size ?? K.size, at = (w, h) => box((c.x ?? K.x) / 100 * F.w, (c.y ?? K.y) / 100 * F.h, w, h), lines = cardLines(c), w = Math.max(...lines.map(l => textWidth(l, size)));
  if (c.style === 'counter' || c.style === 'timer') {
    const n = c.style === 'timer' ? textWidth('0:00', size) + size * 0.9 : Math.max(textWidth(counterText(c.v0 ?? 0), size), textWidth(counterText(c.v1 ?? c.v0 ?? 0), size)) + (c.icon ? size * 1.45 : 0), W = Math.max(n, c.text ? textWidth(c.text, size * 0.42) : 0) + 64, H = size * (c.text ? 1.62 : 1.16) + 30;
    const l = (c.x != null ? c.x / 100 : HUD.x) * F.w, t = c.y != null ? c.y / 100 * F.h - H / 2 : HUD.top * F.h; return { l, r: l + W, t, b: t + H + 9 };
  }
  if (c.style === 'ticket') return at(w + 150, lines.length * size * 1.08 + (c.sub ? size * 0.62 : 0) + 66);
  if (c.style === 'label') return at(w + 86, lines.length * size * 1.08 + 42);
  if (c.style === 'bubble') return at(w + 92, lines.length * size * 1.08 + 56);
  if (c.style === 'end') { const [a, b] = endSizes(c.text, size), [p] = endParts(c.text), wA = textWidth(p, a) + 170, wB = textWidth(endParts(c.text)[1], b) + 28; return at(Math.max(wA, wB), a * 1.36 + b * 1.12 + 24); }
  return at(w + 28, lines.length * size + 28);
}

export function plan(timeline, script = {}, { wide = false } = {}) {
  const v2 = graphicsVersion(timeline, script) >= 2, fps = timeline.fps, total = timeline.frames, F = wide ? FRAME_WIDE : FRAME, C = wide ? CAPTION_WIDE : CAPTION, caps = timeline.captions ?? [];
  const em = v2 ? emphasis(caps, script.lines) : caps.map(() => ({ kind: null, soft: false })), times = schedule(caps, fps, total, undefined, em.map(e => !!e.kind)), hard = [], soft = [];
  const say = (b, what, from) => { const o = outside(b, wide); if (o.length) (v2 ? hard : soft).push(`${what} at ${(from / fps).toFixed(1)} s is in the ${o.join(' and ')}`); };

  // captions: centred at 68 %; anything wider than the safe area shrinks to fit
  const half = (wide ? 0.42 : SAFE.right - 0.5) * F.w;
  let words = caps.map((c, i) => {
    const e = em[i], text = c.text.trim(), n = text.length;
    let size = wide ? (n > 14 ? C.fontSize * 14 / n : C.fontSize) : n > 9 ? C.fontSize * 9.5 / n : C.fontSize;
    if (v2) size = Math.min(C.fontSize * (e.kind ? EMPH[e.kind].scale : 1) * (e.soft ? C.soft : 1), (2 * half - C.stroke - 2 * n) / textWidth(text, 1));
    const w = textWidth(text, size, 1) + C.stroke, b = box(F.w / 2, C.y * F.h, w, size * 0.95 + C.stroke);
    return { text, ...times[i], size, stroke: C.stroke * (v2 ? Math.max(0.75, Math.min(1.15, size / C.fontSize)) : 1), ...e, line: c.line, box: b };
  });

  let cards = (timeline.cards ?? []).filter(c => !(wide && (c.wide === false || /\bep\s*\d+\s+tomorrow/i.test(String(c.text))))).map(c => {
    const from = Math.round(c.start * fps), dur = Math.max(2, Math.round(c.end * fps) - from), end = v2 && !wide && c.style === 'pop' && /^(follow for more|ep\s*\d+\s+tomorrow)/i.test(c.text);
    return end ? { style: 'end', text: c.text, from, dur: total - from } : { ...c, v0: c.from ?? c.value, v1: c.to, from, dur };              // the old "pop at 81 %" end texts sat under the platform's own text
  });
  // the spoken "Follow for more!" builds up word by word and stays to the last frame, instead of flashing by one word at a time
  if (v2 && !wide && !cards.some(c => c.style === 'end') && script.graphics?.end !== false && words.length >= 3 && words.slice(-3).map(w => norm(w.text)).join(' ') === 'follow for more') {
    const w = words.splice(-3); cards.push({ style: 'end', text: w.map(x => x.text).join(' '), from: w[0].from, dur: total - w[0].from, steps: w.map(x => x.from - w[0].from) });
  }
  const endCard = cards.find(c => c.style === 'end'), lastWord = words.at(-1);
  if (endCard && lastWord && lastWord.from + lastWord.dur > endCard.from) {                 // the end line takes the caption's place: the last word is read first (8 frames), then it leaves
    const f = Math.max(endCard.from, lastWord.from + 8); endCard.dur -= f - endCard.from; endCard.from = f; lastWord.dur = Math.min(lastWord.dur, f - lastWord.from);
  }
  const badge = timeline.series?.name && !wide ? { ...timeline.series, box: (() => { const s = v2 ? 40 : 38, w = textWidth(timeline.series.name, s) + (timeline.series.no != null ? textWidth('#' + timeline.series.no, s) + 40 : 0) + 42; return { l: 0.05 * F.w, r: 0.05 * F.w + w, t: 0.105 * F.h, b: 0.105 * F.h + s + 38 }; })() } : null;

  if (badge) say(badge.box, `the series badge "${badge.name}"`, 0);
  for (const w of words) say(w.box, `caption "${w.text}"`, w.from);
  for (const c of cards) {
    if (!STYLES.has(c.style)) { hard.push(`unknown card style "${c.style}" (use ${[...STYLES].join(', ')})`); continue; }
    if (c.style === 'live' || c.style === 'rec') continue;                              // these two imitate a phone screen, corner to corner
    c.box = cardBox(c, F); say(c.box, `${c.style} card "${c.text ?? ''}"`, c.from);
  }
  // two texts on top of each other
  const boxed = [...cards.filter(c => c.box).map(c => ({ n: `${c.style} card "${c.text ?? ''}"`, ...c })), ...(badge ? [{ n: 'the series badge', from: 0, dur: total, box: badge.box }] : [])];
  boxed.forEach((a, i) => { for (const b of [...boxed.slice(i + 1), ...words.map(w => ({ n: `caption "${w.text}"`, ...w }))]) if (a.from < b.from + b.dur && b.from < a.from + a.dur && overlap(a.box, b.box)) (v2 ? hard : soft).push(`${a.n} and ${b.n} overlap at ${(Math.max(a.from, b.from) / fps).toFixed(1)} s`); });

  const end = cards.find(c => c.style === 'end');
  if (v2 && !wide && caps.length) {
    if (end && total - end.from - (end.steps?.at(-1) ?? 0) < fps * 0.7) soft.push(`the end line is complete for only ${((total - end.from - (end.steps?.at(-1) ?? 0)) / fps).toFixed(2)} s; give the last beat 0.7 s or more after the voice (pad)`);
    const lines = new Map(); words.forEach(w => lines.set(w.line, (lines.get(w.line) ?? false) || !!w.kind)); const flat = [...lines].filter(([, k]) => !k).map(([l]) => l);
    if (flat.length > lines.size / 2) soft.push(`${flat.length} of ${lines.size} lines have no key word (write it in CAPS in the caption or add "key"): ${flat.join(', ')}`);
  }
  const quick = words.filter(w => w.dur < 4); if (quick.length) soft.push(`${quick.length} word(s) are up for under 4 frames: ${quick.slice(0, 6).map(w => `"${w.text}" at ${(w.from / fps).toFixed(1)} s`).join(', ')} (often equal start times in words.json)`);
  return { v2, words, cards, badge, hard, soft, safe: safeRect(wide) };
}
