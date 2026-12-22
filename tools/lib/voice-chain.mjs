// Voice chain for the final mix (synth-audio runs it on voices/*.wav, so every existing episode gets it without new takes or new timing).
//   high-pass 85 Hz -> tone match per character -> de-ess -> gentle compression -> same loudness on every line -> peak control
// Zero latency and the same length in and out: captions, lip-sync and animation stay aligned to the sample.
import { SR, undb } from './wav.mjs';
import { biquad, bandLevels, compress, limit, lufs, rng } from './dsp.mjs';
// Tone reference: level of each band against the 400-1600 Hz body of the voice. The long-term average speech spectrum (Byrne et al. 1994) gives
// -3 / -14 / -20 / -22; a mixed voice sits brighter. The channel's best past Short (dec02c) measures about -8 / -16 / -21 above 2 kHz, the December
// Shorts -4 / -10 / -14 (sharp on a phone, which has no bass to balance it). The target is dec02c with 1.5-2 dB more presence and consonants.
export const BANDS = { body: [400, 1600], mud: [180, 340], presence: [2000, 4800], sib: [5500, 9500], air: [10000, 15000] };
export const TARGET = { mud: -3, presence: -6.5, sib: -14, air: -19 };       // dB relative to body
export const VOICE_LUFS = -14;       // every line before the master (gain_db in script.json still offsets a line)
export function tone(x) { const k = Object.keys(BANDS), l = bandLevels(x, k.map(b => BANDS[b])), o = {}; k.forEach((b, i) => { o[b] = l[i] - l[0]; }); return o; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// one EQ setting per character, measured over all of their lines (so a whisper and a shout keep their difference)
export function eqFor(clips) {
  const all = new Float32Array(clips.reduce((s, c) => s + c.length, 0)); let o = 0; for (const c of clips) { all.set(c, o); o += c.length; }
  const t = tone(all), d = b => TARGET[b] - t[b];
  return { measured: t, mud: clamp(d('mud') * 0.6, -5, 1.5), presence: clamp(d('presence') * 0.7, -5, 3), sib: clamp(d('sib') * 0.7, -6, 2), air: clamp(d('air') * 0.6, -4, 2) };
}
export function deEss(x, { rel = -7, ratio = 4, max = 9 } = {}) {      // turns down 5-10 kHz only while it sticks out of the rest of the voice
  const s = biquad(biquad(x, 'hp', 4800, 0.707), 'lp', 11000, 0.707), y = Float32Array.from(x), a = Math.exp(-1 / (0.001 * SR)), r = Math.exp(-1 / (0.045 * SR)), slow = Math.exp(-1 / (0.06 * SR)); let es = 0, ef = 1e-9, g = 0;
  for (let i = 0; i < x.length; i++) { const ss = s[i] * s[i], ff = x[i] * x[i]; es = Math.max(ss, es * (ss > es ? a : r)); ef = slow * ef + (1 - slow) * ff; const over = 10 * Math.log10((es + 1e-10) / (2 * ef + 1e-8)) - rel, t = clamp(over * (1 - 1 / ratio), 0, max); g = t > g ? a * g + (1 - a) * t : r * g + (1 - r) * t; y[i] += s[i] * (Math.pow(10, -g / 20) - 1); }
  return y;
}
export function voiceChain(x, eq, gainDb = 0) {
  let y = biquad(x, 'hp', 85, 0.707);
  if (Math.abs(eq.mud) > 0.4) y = biquad(y, 'peak', 250, 0.9, eq.mud);
  if (Math.abs(eq.presence) > 0.4) y = biquad(y, 'peak', 3100, 0.8, eq.presence);
  if (Math.abs(eq.sib) > 0.4) y = biquad(y, 'peak', 7200, 0.9, eq.sib);
  if (Math.abs(eq.air) > 0.4) y = biquad(y, 'hishelf', 11000, 0.7, eq.air);
  y = deEss(y); const c = compress(y); y = c.y;
  let g = undb(VOICE_LUFS + gainDb - lufs([y, y])); for (let i = 0; i < y.length; i++) y[i] *= g;
  limit([y], -2.5);                                                      // catches the odd scream peak so the master limiter does not have to
  g = undb(VOICE_LUFS + gainDb - lufs([y, y])); for (let i = 0; i < y.length; i++) y[i] *= g;
  return { y, gr: c.gr };
}
