// The sound of a place: a quiet bed that never stops (so a pause in the talking is a pause, not a dead speaker) and a small shared reverb.
// Kinds: room, roomNight, bath, hall, kitchen, street, park, townNight, yardNight, none
import { SR, undb, rms } from './wav.mjs';
import { biquad, rng } from './dsp.mjs';
const TAU = Math.PI * 2;
export const KINDS = {        // level: bed RMS in dBFS against voices at -14 LUFS | wet: reverb send for voices and effects (dB) | rt: reverb time (s) | surface: footsteps
  room:      { level: -44, wet: -23, rt: 0.28, bright: 5000, surface: 'wood' },
  roomNight: { level: -44, wet: -23, rt: 0.28, bright: 4500, surface: 'wood', crickets: 0.25 },
  kitchen:   { level: -43, wet: -21, rt: 0.35, bright: 6500, surface: 'tile', hum: 1 },
  bath:      { level: -43, wet: -15, rt: 0.6, bright: 8000, surface: 'tile', drips: 1 },
  hall:      { level: -44, wet: -18, rt: 0.55, bright: 5000, surface: 'wood' },
  street:    { level: -39, wet: -30, rt: 0.35, bright: 3500, surface: 'pavement', birds: 1, breeze: 1 },
  park:      { level: -39, wet: -36, rt: 0.2, bright: 3500, surface: 'grass', birds: 1.4, breeze: 1.3 },
  townNight: { level: -42, wet: -30, rt: 0.35, bright: 3500, surface: 'pavement', crickets: 1, breeze: 0.8 },
  yardNight: { level: -42, wet: -36, rt: 0.2, bright: 3000, surface: 'snow', breeze: 1.2 },
  none:      { level: -120, wet: -120, rt: 0.1, bright: 3000, surface: 'wood' },
};
export function impulse(kind, ch) { const k = KINDS[kind], R = rng(`ir ${kind} ${ch}`), pre = Math.round(0.014 * SR), n = Math.round(k.rt * SR), h = new Float32Array(pre + n); for (let i = 0; i < n; i++) h[pre + i] = R.n() * Math.exp(-6.9 * i / n) * Math.min(1, i / 200);
  const y = biquad(biquad(h, 'hp', 220), 'lp', k.bright); let e = 0; for (const v of y) e += v * v; e = Math.sqrt(e); for (let i = 0; i < y.length; i++) y[i] /= e; return y; }
function bird(R, o, at, g) { const sp = Math.floor(R.r(0, 3)), n = Math.floor(R.r(2, 6)), f0 = [3400, 4300, 2700][sp] * R.r(0.92, 1.08); let t = at; for (let k = 0; k < n; k++) { const d = [0.07, 0.045, 0.13][sp] * R.r(0.8, 1.2), sw = [0.35, -0.28, 0.16][sp] * R.r(0.7, 1.2), m = Math.round(d * SR), a = Math.round(t * SR); let ph = 0;
  for (let i = 0; i < m && a + i < o.length; i++) { const u = i / m; ph += TAU * f0 * (1 + sw * Math.sin(Math.PI * u) + (sp === 2 ? 0.03 * Math.sin(u * 40) : 0)) / SR; o[a + i] += g * Math.sin(ph) * Math.sin(Math.PI * u) ** 1.4; } t += d + R.r(0.03, 0.09); } }
function cricket(R, o, at, g, f) { for (let k = 0; k < 3; k++) { const a = Math.round((at + k * 0.034) * SR), m = Math.round(0.022 * SR); for (let i = 0; i < m && a + i < o.length; i++) o[a + i] += g * Math.sin(TAU * f * i / SR) * Math.sin(Math.PI * i / m); } }
// stereo bed of `sec` seconds; slow drift, no audible loop
export function bedOf(kind, sec, seed) {
  const k = KINDS[kind], n = Math.ceil(sec * SR); if (k.level < -100) return [new Float32Array(n), new Float32Array(n)];
  return [0, 1].map(ch => {
    const R = rng(`amb ${seed} ${kind} ${ch}`), out = !!k.breeze, x = new Float32Array(n); let p0 = 0, p1 = 0, p2 = 0;
    for (let i = 0; i < n; i++) { const w = R.n(); p0 = 0.99765 * p0 + w * 0.099; p1 = 0.963 * p1 + w * 0.2965; p2 = 0.57 * p2 + w * 1.0527; x[i] = p0 + p1 + p2 + w * 0.1848; }      // pink noise
    let y = biquad(biquad(x, 'hp', out ? 160 : 130), 'lp', out ? 1500 : 900, 0.6); const D = rng(`drift ${seed} ${kind}`); let g = 1, t = 1; const am = out ? 0.55 * k.breeze : 0.12;
    for (let i = 0; i < n; i++) { if (i % 36000 === 0) t = 1 + am * D.n(); g += (t - g) * 0.00004; y[i] *= g; }
    if (out) { const leaf = biquad(biquad(x, 'hp', 2200), 'lp', 7000); let q = 0, qt = 0; const G = rng(`leaf ${seed}`); for (let i = 0; i < n; i++) { if (i % 24000 === 0) qt = G.u() ** 2; q += (qt - q) * 0.00006; y[i] += leaf[i] * 0.22 * q; } }
    const r = rms(y) || 1, lv = undb(k.level); for (let i = 0; i < n; i++) y[i] *= lv / r;
    if (k.hum) for (let i = 0; i < n; i++) y[i] += lv * 0.35 * (Math.sin(TAU * 120 * i / SR) + 0.5 * Math.sin(TAU * 240 * i / SR) + 0.25 * Math.sin(TAU * 360 * i / SR));
    const E = rng(`events ${seed} ${kind}`);
    if (k.birds) for (let s = E.r(0.2, 1.5); s < sec; s += E.r(1.4, 4.2) / k.birds) { const pan = E.u(), g1 = undb(-37) * E.r(0.35, 1); const B = rng(`bird ${seed} ${s}`); bird(B, y, s, g1 * (ch ? pan : 1 - pan) * 1.4); }
    if (k.crickets) for (let s = E.r(0, 0.4), f = 4300; s < sec; s += E.r(0.42, 0.6)) cricket(E, y, s, undb(-47) * k.crickets * (ch ? 1 : 0.6), f * (1 + 0.004 * E.n()));
    if (k.drips) for (let s = E.r(0.5, 1.6); s < sec; s += E.r(1.6, 3.6)) { const f = E.r(1000, 1700), a = Math.round(s * SR), g1 = undb(-37) * E.r(0.5, 1); let ph = 0; for (let i = 0; i < 6000 && a + i < n; i++) { ph += TAU * f * (1 + i / 30000) / SR; y[a + i] += g1 * Math.sin(ph) * Math.exp(-i / 900) * Math.min(1, i / 30); } }
    return y;
  });
}
