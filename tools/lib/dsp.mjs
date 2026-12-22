// Small audio DSP kit shared by synth-audio, process-voices, check-mix and mux-audio (48 kHz Float32, plain JS, no dependencies).
import { SR, db, undb } from './wav.mjs';
const TAU = Math.PI * 2;

// ---- repeatable randomness: every event gets its own stream, so adding one effect never changes the others
export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seedText) { let a = hash(seedText); const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, r: (lo, hi) => lo + (hi - lo) * u(), n: () => u() * 2 - 1, pick: a => a[Math.floor(u() * a.length)] }; }

// ---- biquads (RBJ cookbook). biquad() returns a filtered copy
export function coef(type, f, Q = 0.707, gainDb = 0) {
  const w = TAU * Math.min(f, SR * 0.49) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * Q), A = Math.pow(10, gainDb / 40), s = 2 * Math.sqrt(A) * al; let b, a;
  if (type === 'hp') { b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]; }
  else if (type === 'lp') { b = [(1 - c) / 2, 1 - c, (1 - c) / 2]; a = [1 + al, -2 * c, 1 - al]; }
  else if (type === 'bp') { b = [al, 0, -al]; a = [1 + al, -2 * c, 1 - al]; }
  else if (type === 'peak') { b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]; }
  else if (type === 'hishelf') { b = [A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s)]; a = [A + 1 - (A - 1) * c + s, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s]; }
  else throw new Error('biquad type ' + type);
  return [b[0] / a[0], b[1] / a[0], b[2] / a[0], a[1] / a[0], a[2] / a[0]];
}
export function run(x, [b0, b1, b2, a1, a2]) { const y = new Float32Array(x.length); let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; y[i] = o; } return y; }
export const biquad = (x, type, f, Q, g) => run(x, coef(type, f, Q, g));

// ---- loudness (ITU-R BS.1770-4 / EBU R128)
const K1 = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], K2 = [1, -2, 1, -1.99004745483398, 0.99007225036621];
export const kWeight = x => run(run(x, K1), K2);
const E2L = e => -0.691 + 10 * Math.log10(Math.max(e, 1e-12));
// chans: [L, R]; mono clips are passed as [x, x]. Returns integrated loudness (gated)
export function lufs(chans) { return lufsOf(powerCurve(chans, 0.1)); }
export function powerCurve(chans, hop = 0.1) { const h = Math.round(SR * hop), n = Math.floor(chans[0].length / h), p = new Float64Array(n);
  chans.forEach((c, j) => { if (j && c === chans[0]) { for (let i = 0; i < n; i++) p[i] *= 2; return; } const k = kWeight(c); for (let i = 0; i < n; i++) { let s = 0; for (let q = i * h; q < (i + 1) * h; q++) s += k[q] * k[q]; p[i] += s / h; } }); return p; }
function lufsOf(p) { const b = []; for (let i = 0; i + 4 <= p.length; i++) b.push((p[i] + p[i + 1] + p[i + 2] + p[i + 3]) / 4); if (!b.length) b.push(p.reduce((a, v) => a + v, 0) / Math.max(1, p.length));
  const mean = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length), g1 = b.filter(v => E2L(v) > -70), r = E2L(mean(g1)) - 10; return E2L(mean(g1.filter(v => E2L(v) > r))); }
// loudest 50 ms, K-weighted: what sets how loud a short effect feels (peak level does not: a 60 Hz thump and a click with the same peak differ by 20 dB on a phone)
export function hitLoudness(x) { const k = kWeight(x), w = Math.round(SR * 0.05); let s = 0, m = 0; for (let i = 0; i < k.length; i++) { s += k[i] * k[i]; if (i >= w) s -= k[i - w] * k[i - w]; if (s > m) m = s; } return 10 * Math.log10(Math.max(1e-12, m / w)); }

// ---- true peak: 4x polyphase interpolation (12-tap windowed sinc per phase)
const TPF = [1, 2, 3].map(p => { const h = []; for (let k = -6; k < 6; k++) { const t = k + 1 - p / 4; h.push((Math.abs(t) < 1e-9 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos(Math.PI * t / 6.5))); } const s = h.reduce((a, b) => a + b); return h.map(v => v / s); });
export function tpAt(x, i) { let m = Math.abs(x[i]); if (m < 0.2) return m; for (const h of TPF) { let s = 0; for (let k = 0; k < 12; k++) s += h[k] * (x[i + k - 5] || 0); m = Math.max(m, Math.abs(s)); } return m; }
export function truePeak(chans) { let m = 0; for (const x of chans) for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m * 0.7) m = Math.max(m, tpAt(x, i)); } return db(m); }

// look-ahead limiter on linked channels: no latency (the gain curve is computed ahead), true-peak ceiling. Changes the arrays in place, returns the deepest reduction (dB)
export function limit(chans, ceilDb, { look = 0.004, release = 0.09 } = {}) {
  const n = chans[0].length, c = undb(ceilDb), L = Math.round(look * SR), need = new Float32Array(n).fill(1);
  for (const x of chans) for (let i = 0; i < n; i++) { const p = tpAt(x, i); if (p > c) need[i] = Math.min(need[i], c / p); }
  // minimum over the next/previous L samples (monotonic queue), then smooth with the same window: the gain is already down when the peak arrives
  const mn = slidingMin(need, L), g = new Float32Array(n); const rel = Math.exp(-1 / (release * SR)); let y = 1;
  for (let i = 0; i < n; i++) { y = mn[i] < y ? mn[i] : 1 - (1 - y) * rel; if (y > mn[i]) y = mn[i]; g[i] = y; }
  const s = boxSmooth(g, L); let lo = 1;
  for (let i = 0; i < n; i++) { if (s[i] < lo) lo = s[i]; for (const x of chans) x[i] *= s[i]; }
  return db(lo);
}
export function slidingMin(x, L) { const n = x.length, y = new Float32Array(n), q = new Int32Array(n); let h = 0, t = 0;
  for (let i = 0; i < n + L; i++) { if (i < n) { while (t > h && x[q[t - 1]] >= x[i]) t--; q[t++] = i; } const o = i - L; if (o >= 0) { while (q[h] < o - L) h++; y[o] = x[q[h]]; } } return y; }
export function boxSmooth(x, L) { const n = x.length, y = new Float32Array(n); let s = 0, c = 0; for (let i = -L; i < n; i++) { const a = i + L, b = i - L - 1; if (a < n) { s += x[a]; c++; } if (b >= 0) { s -= x[b]; c--; } if (i >= 0) y[i] = s / c; } return y; }

// compressor: RMS detector, soft knee, wet/dry. Returns { y, gr } (gr = average reduction in dB while active)
export function compress(x, { thr = -22, ratio = 3, knee = 8, attack = 0.008, release = 0.12, wet = 0.8 } = {}) {
  const y = new Float32Array(x.length), a = Math.exp(-1 / (attack * SR)), r = Math.exp(-1 / (release * SR)), d = Math.exp(-1 / (0.01 * SR)); let e = 0, g = 0, sum = 0, cnt = 0;
  for (let i = 0; i < x.length; i++) { e = d * e + (1 - d) * x[i] * x[i]; const l = 10 * Math.log10(e + 1e-12), o = l - thr; const t = o <= -knee / 2 ? 0 : o >= knee / 2 ? o * (1 - 1 / ratio) : (1 - 1 / ratio) * (o + knee / 2) ** 2 / (2 * knee);
    g = t > g ? a * g + (1 - a) * t : r * g + (1 - r) * t; if (l > -40) { sum += g; cnt++; } y[i] = x[i] * (1 - wet + wet * Math.pow(10, -g / 20)); }
  return { y, gr: sum / Math.max(1, cnt) };
}

// ---- FFT (radix 2, in place) + convolution (for the room reverbs) + band levels
export function fft(re, im, inv = false) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, ang = (inv ? TAU : -TAU) / len, cs = new Float64Array(h), sn = new Float64Array(h); for (let k = 0; k < h; k++) { cs[k] = Math.cos(ang * k); sn[k] = Math.sin(ang * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const a = i + k, b = a + h, xr = re[b] * cs[k] - im[b] * sn[k], xi = re[b] * sn[k] + im[b] * cs[k]; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
export function convolve(x, h) { const B = 1 << 16, M = B - h.length + 1, y = new Float32Array(x.length), Hr = new Float64Array(B), Hi = new Float64Array(B); Hr.set(h); fft(Hr, Hi);
  for (let o = 0; o < x.length; o += M) { const re = new Float64Array(B), im = new Float64Array(B); let any = false; for (let i = 0; i < M && o + i < x.length; i++) { re[i] = x[o + i]; if (re[i]) any = true; } if (!any) continue;
    fft(re, im); for (let i = 0; i < B; i++) { const r = re[i] * Hr[i] - im[i] * Hi[i]; im[i] = re[i] * Hi[i] + im[i] * Hr[i]; re[i] = r; } fft(re, im, true); for (let i = 0; i < B && o + i < y.length; i++) y[o + i] += re[i]; } return y; }
// power (dB) of the active part of x in each [lo, hi] Hz band
export function bandLevels(x, bands) { const n = 4096, P = new Float64Array(n / 2), fr = []; let mx = 0;
  for (let o = 0; o + n <= x.length; o += n / 2) { let e = 0; for (let i = 0; i < n; i += 4) e += x[o + i] ** 2; fr.push([o, e]); mx = Math.max(mx, e); }
  for (const [o, e] of fr) { if (e < mx * 0.003) continue; const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[o + i] * (0.5 - 0.5 * Math.cos(TAU * i / n)); fft(re, im); for (let i = 0; i < n / 2; i++) P[i] += re[i] ** 2 + im[i] ** 2; }
  return bands.map(([a, b]) => { let s = 0; for (let i = Math.ceil(a * n / SR); i < b * n / SR && i < n / 2; i++) s += P[i]; return 10 * Math.log10(s + 1e-12); }); }
// play a sound at another speed (pitch + length), linear interpolation: used for small variations
export function repitch(x, k) { const n = Math.floor(x.length / k) - 1, y = new Float32Array(Math.max(1, n)); for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), f = p - j; y[i] = x[j] * (1 - f) + (x[j + 1] || 0) * f; } return y; }
