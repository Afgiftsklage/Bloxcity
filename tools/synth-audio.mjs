// The whole soundtrack of an episode, mixed and mastered: voices (tools/lib/voice-chain.mjs), music from cleared cues, effects and automatic
// footsteps (tools/lib/foley.mjs, scene-sound.mjs), the sound of each place (ambience.mjs), ducking, then a master at -14 LUFS with a true-peak ceiling.
// usage: node tools/synth-audio.mjs ep01   ->  episodes/ep01/audio/{voice,music,sfx,bed,mix}.wav + events.json  (--stems adds ambience.wav)
//   mix.wav is the finished master: the video plays it (timeline.master). bed.wav = everything except the voices, on the same scale as voice.wav.
// script.json "sound" (all optional): { "ambience": "room" | false | { "default", "places": {place: kind}, "beats": {beat: kind} }, "foley": false,
//   "narrator": "bean" (dry voice), "musicSnap": false, "lufs": -14 }
import fs from 'node:fs';
import { SR, decode, writeWav, rms, db, undb } from './lib/wav.mjs';
import { biquad, boxSmooth, convolve, hitLoudness, kWeight, limit, lufs, powerCurve, repitch, rng, truePeak } from './lib/dsp.mjs';
import { eqFor, tone as toneOf, voiceChain, VOICE_LUFS } from './lib/voice-chain.mjs';
import { FOLEY, vary } from './lib/foley.mjs';
import { KINDS, bedOf, impulse } from './lib/ambience.mjs';
import { sceneSound } from './lib/scene-sound.mjs';
import { mixSignature } from './lib/mix-signature.mjs';
const ep = process.argv[2] || 'ep01', dir = `episodes/${ep}`;
const tl = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)), script = JSON.parse(fs.readFileSync(`${dir}/script.json`));
if (script.sound?.version === 1) {      // an episode delivered before the December 2026 sound upgrade keeps its old mix when it is rebuilt: "sound": { "version": 1 } in script.json
  await import('./synth-audio-v1.mjs'); const t = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)); if (t.master) { delete t.master; fs.writeFileSync(`${dir}/timeline.json`, JSON.stringify(t, null, 1)); }
  process.exit(0);
}
const N = Math.ceil(tl.duration * SR), TAU = Math.PI * 2;
const MARGIN_DB = 7.5;                           // every word sits at least this far above music + effects + ambience (check-mix fails below 6)
const MUSIC_UNDER = -14, MUSIC_OPEN = -8.5;      // music loudness against the voices: while someone talks | in a real pause
const MASTER_LUFS = script.sound?.lufs ?? -14, CEILING = -1.5;       // YouTube turns louder files down and leaves quieter ones quiet; AAC adds up to ~0.4 dB of peak

// ------------------------------------------------------------------ tiny DSP toolkit
let seed = 1234; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0, seed / 4294967296 * 2 - 1);
const buf = sec => new Float32Array(Math.ceil(sec * SR));
const env = (i, n, a = 0.005, r = 0.05) => Math.min(1, i / (a * SR)) * Math.min(1, (n - i) / (r * SR));
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function lowpass(x, fc) { const a = 1 - Math.exp(-TAU * fc / SR); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } return x; }
function highpass(x, fc) { const a = 1 - Math.exp(-TAU * fc / SR); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] -= y; } return x; }
function bandpass(x, f0, q, f1 = f0) {            // state-variable filter with optional frequency sweep f0 -> f1
  let lo = 0, bp = 0; for (let i = 0; i < x.length; i++) { const f = 2 * Math.sin(Math.PI * (f0 + (f1 - f0) * i / x.length) / SR); const hi = x[i] - lo - bp / q; bp += f * hi; lo += f * bp; x[i] = bp; } return x; }
const norm = (x, peak = 1) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; };
function pluck(freq, dur, bright = 0.5, damp = 0.996) {        // Karplus-Strong plucked string (pizzicato / music box)
  const n = buf(dur), P = Math.max(2, Math.round(SR / freq)), d = new Float32Array(P); let prev = 0;
  for (let i = 0; i < P; i++) { const w = rnd(); prev = prev + bright * (w - prev); d[i] = prev; }
  for (let i = 0; i < n.length; i++) { const k = i % P, nx = (k + 1) % P, v = d[k]; n[i] = v * env(i, n.length, 0.001, 0.03); d[k] = (v + d[nx]) * 0.5 * damp; }
  return n;
}
function tone(dur, f, shape = 'sine', a = 0.005, r = 0.05) {   // f: number or (t)=>Hz
  const n = buf(dur); let ph = 0;
  for (let i = 0; i < n.length; i++) { const t = i / SR; ph += TAU * (typeof f === 'function' ? f(t) : f) / SR;
    const s = shape === 'sine' ? Math.sin(ph) : shape === 'saw' ? ((ph / TAU) % 1) * 2 - 1 : shape === 'tri' ? Math.asin(Math.sin(ph)) * 2 / Math.PI : Math.sign(Math.sin(ph));
    n[i] = s * env(i, n.length, a, r); }
  return n;
}
const noise = (dur, a = 0.003, r = 0.03) => { const n = buf(dur); for (let i = 0; i < n.length; i++) n[i] = rnd() * env(i, n.length, a, r); return n; };
const decay = (x, tau) => { for (let i = 0; i < x.length; i++) x[i] *= Math.exp(-i / (tau * SR)); return x; };
const mixin = (a, b, g = 1, at = 0) => { const o = Math.round(at * SR); for (let i = 0; i < b.length && i + o < a.length; i++) a[i + o] += b[i] * g; return a; };

// ------------------------------------------------------------------ sound effects
const SFX = {
  tick: () => norm(mixin(decay(bandpass(noise(0.05), 3200, 4), 0.006), decay(tone(0.05, 1900), 0.008), 0.5), 0.5),
  ding: () => { const o = buf(1.1); [[1318.5, 1], [2637, 0.5], [3990, 0.25], [5300, 0.12]].forEach(([f, g], i) => mixin(o, decay(tone(1.1, f), 0.42 / (1 + i * 0.5)), g)); return norm(o, 0.5); },
  gurgle: () => { const o = tone(0.7, t => 62 + 30 * Math.sin(t * 34) + 22 * Math.sin(t * 9.1), 'saw', 0.06, 0.2); lowpass(o, 420); mixin(o, bandpass(noise(0.7, 0.1, 0.2), 180, 3, 320), 0.6); for (let i = 0; i < o.length; i++) o[i] *= 0.6 + 0.4 * Math.sin(i / SR * 27); return norm(o, 0.55); },
  plink: c => norm(pluck(mtof([69, 72, 76, 79, 81][(c.note ?? 0) % 5]), 0.4, 0.7, 0.99), 0.5),
  shimmer: () => { const o = buf(0.8); for (let i = 0; i < 9; i++) mixin(o, decay(tone(0.3, 2400 + 3600 * Math.abs(rnd())), 0.07), 0.5, i * 0.055 + Math.abs(rnd()) * 0.02); return norm(o, 0.35); },
  sparkle: () => { const o = buf(0.7); [84, 88, 91, 96, 100].forEach((m, i) => mixin(o, decay(tone(0.35, mtof(m)), 0.09), 0.6, i * 0.06)); return norm(o, 0.38); },
  sting: () => { const o = buf(0.9); [45, 46, 57, 63, 70].forEach(m => mixin(o, tone(0.9, mtof(m), 'saw', 0.004, 0.3), 0.4)); lowpass(o, 2600); decay(o, 0.3); mixin(o, decay(tone(0.5, t => 80 - 60 * t), 0.2), 1.2); return norm(o, 0.7); },
  rumble: () => { const o = lowpass(lowpass(noise(1.5, 0.3, 0.7), 90), 90); mixin(o, tone(1.5, t => 44 + 3 * Math.sin(t * 5), 'sine', 0.3, 0.7), 0.012); return norm(o, 0.55); },
  boom: () => { const o = tone(0.8, t => 34 + 60 * Math.exp(-t * 14), 'sine', 0.002, 0.3); decay(o, 0.28); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 2.2); mixin(o, decay(lowpass(noise(0.2), 900), 0.03), 0.5); return norm(o, 0.75); },
  boing: () => norm(decay(tone(0.5, t => 190 + 420 * t + 60 * Math.sin(t * 58) * Math.exp(-t * 5), 'tri'), 0.22), 0.5),
  slide: () => norm(tone(0.42, t => 1350 * Math.pow(0.28, t / 0.42), 'tri', 0.01, 0.08), 0.32),
  thud: () => norm(mixin(decay(tone(0.25, t => 48 + 70 * Math.exp(-t * 30)), 0.07), decay(lowpass(noise(0.05), 1200), 0.01), 0.5), 0.7),
  step: () => norm(mixin(decay(tone(0.09, t => 70 + 90 * Math.exp(-t * 50)), 0.025), decay(highpass(noise(0.03), 2500), 0.006), 0.25), 0.42),
  whoosh: () => { const o = bandpass(noise(0.45, 0.01, 0.1), 350, 1.6, 3400); for (let i = 0; i < o.length; i++) o[i] *= Math.pow(Math.sin(Math.PI * i / o.length), 1.5); return norm(o, 0.55); },
  pop: () => norm(decay(tone(0.09, t => 380 + 5200 * t), 0.03), 0.5),
  wah: () => { const o = buf(0.75); [[62, 0], [61, 0.3]].forEach(([m, at]) => { const n = tone(0.4, t => mtof(m) * (1 - 0.03 * t / 0.4), 'saw', 0.02, 0.1); bandpass(n, 900, 2.5, 350); mixin(o, n, 1, at); }); return norm(o, 0.5); },
  click: () => norm(mixin(decay(bandpass(noise(0.03), 2400, 3), 0.004), decay(bandpass(noise(0.03), 1500, 3), 0.005), 0.8, 0.028), 0.6),
  creak: () => { const o = tone(0.55, t => 170 + 150 * t + 25 * Math.sin(t * 43), 'saw', 0.03, 0.12); for (let i = 0; i < o.length; i++) o[i] *= 0.5 + 0.5 * Math.sign(Math.sin(i / SR * TAU * (38 + 30 * i / o.length))); bandpass(o, 1100, 3, 1700); return norm(o, 0.35); },
  scratch: () => { const o = noise(0.32, 0.005, 0.03); let lo = 0, bp = 0; for (let i = 0; i < o.length; i++) { const t = i / o.length, f = 2 * Math.sin(Math.PI * (700 + 2600 * Math.abs(Math.sin(t * Math.PI * 1.5))) / SR), hi = o[i] - lo - bp / 4; bp += f * hi; lo += f * bp; o[i] = bp * (1 - t); } return norm(o, 0.5); },
  squeak: () => norm(tone(0.16, t => 1700 + 1100 * Math.sin(t / 0.16 * Math.PI), 'sine', 0.01, 0.04), 0.3),
  kaching: () => { const o = buf(0.9); mixin(o, decay(bandpass(noise(0.08), 4200, 5), 0.02), 0.6); [[2093, 0.07], [2637, 0.07], [3136, 0.16], [4186, 0.16]].forEach(([f, at]) => mixin(o, decay(tone(0.7, f), 0.16), 0.5, at)); return norm(o, 0.42); },
  knock: () => norm(mixin(decay(tone(0.12, t => 150 + 120 * Math.exp(-t * 60)), 0.03), decay(bandpass(noise(0.06), 900, 3), 0.012), 0.7), 0.7),
  doorslam: () => { const o = decay(tone(0.4, t => 55 + 90 * Math.exp(-t * 40)), 0.09); mixin(o, decay(lowpass(noise(0.25), 1400), 0.04), 0.9); mixin(o, decay(bandpass(noise(0.05), 2600, 4), 0.006), 0.5, 0.03); return norm(o, 0.8); },
  crash: () => { const o = buf(0.9); mixin(o, decay(highpass(noise(0.5), 2500), 0.12), 1); for (let i = 0; i < 14; i++) mixin(o, decay(tone(0.25, 2200 + 5200 * Math.abs(rnd())), 0.05), 0.35, 0.02 + Math.abs(rnd()) * 0.45); mixin(o, decay(tone(0.2, t => 60 + 100 * Math.exp(-t * 40)), 0.05), 0.9); return norm(o, 0.75); },
  cricket: () => { const o = buf(0.5); for (let k = 0; k < 3; k++) { const n = tone(0.07, 4300, 'sine', 0.004, 0.01); for (let i = 0; i < n.length; i++) n[i] *= 0.5 + 0.5 * Math.sign(Math.sin(i / SR * TAU * 55)); mixin(o, n, 1, k * 0.11); } return norm(o, 0.22); },
  blip: () => { const o = buf(0.22); [[88, 0], [95, 0.06]].forEach(([m, at]) => mixin(o, decay(tone(0.14, mtof(m), 'square', 0.002, 0.02), 0.06), 1, at)); return norm(lowpass(o, 7000), 0.42); },          // 8-bit coin (EP05)
  jingle: () => { const o = buf(1.3); [72, 76, 79, 84, 88, 91].forEach((m, i) => mixin(o, tone(0.12, mtof(m), 'square', 0.002, 0.02), 0.6, i * 0.07));                                          // loud 8-bit title fanfare (EP05)
    [72, 76, 79, 84].forEach(m => mixin(o, decay(tone(0.85, mtof(m), 'square', 0.003, 0.2), 0.4), 0.35, 0.45)); mixin(o, decay(tone(0.85, mtof(48), 'tri', 0.003, 0.2), 0.45), 0.9, 0.45); return norm(lowpass(o, 6500), 0.8); },
  chomp: () => { const o = buf(0.3); [0, 0.13].forEach(at => mixin(o, decay(lowpass(noise(0.1), 1800), 0.025), 1, at)); mixin(o, decay(tone(0.12, 110), 0.03), 0.6); return norm(o, 0.55); },
  buzz: c => { const d = c.dur ?? 0.9, o = tone(d, t => 118 + 4 * Math.sin(t * 31), 'saw', 0.02, 0.06); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * 3) * (0.8 + 0.2 * Math.sin(i / SR * TAU * 9)); bandpass(o, 900, 0.8, 2200); mixin(o, bandpass(noise(d, 0.02, 0.06), 3500, 2, 5000), 0.15); return norm(o, 0.42); },   // electric beard trimmer (dec08)
  meow: () => { const o = tone(0.7, t => 520 + 380 * Math.sin(Math.PI * Math.min(1, t / 0.55)) - 120 * t, 'saw', 0.04, 0.18); for (let i = 0; i < o.length; i++) o[i] *= 0.75 + 0.25 * Math.sin(i / SR * TAU * 7); const a = bandpass(o.slice(), 1100, 3, 1700); mixin(a, bandpass(o, 2600, 4, 3400), 0.5); return norm(a, 0.45); },   // cartoon cat yowl (dec08)
  rattle: () => { const o = buf(0.5); for (let i = 0; i < 9; i++) { const at = i * 0.045 + Math.abs(rnd()) * 0.025; mixin(o, decay(bandpass(noise(0.04), 1700 + 1500 * Math.abs(rnd()), 3), 0.008), 0.9, at); mixin(o, decay(tone(0.05, 330 + 260 * Math.abs(rnd()), 'tri'), 0.012), 0.5, at); } return norm(o, 0.5); },   // loose pieces in a shaken box (EP07)
  squish: () => { const o = lowpass(noise(0.22, 0.03, 0.12), 520); mixin(o, tone(0.2, t => 150 - 260 * t, 'sine', 0.02, 0.1), 0.5); return norm(o, 0.42); },                                              // soft parcel: it's socks (EP07)
  sleigh: () => { const o = buf(0.75); for (let k = 0; k < 6; k++) { const at = k * 0.085; [2350, 3120, 4170, 5230, 6410].forEach((f, i) => mixin(o, decay(tone(0.16, f * (1 + 0.012 * rnd())), 0.03 + 0.012 * i), 0.5 / (1 + i * 0.35), at));
      mixin(o, decay(highpass(noise(0.05), 5000), 0.012), 0.35, at); } for (let i = 0; i < o.length; i++) o[i] *= 1 - 0.55 * i / o.length; return norm(o, 0.34); },                                         // sleigh bells (EP07)
  // voice-free gags (Dec 2026)
  alarm: () => { const o = buf(0.62); for (let k = 0; k < 4; k++) mixin(o, tone(0.07, 2050, 'square', 0.002, 0.008), 1, k * 0.14); return norm(lowpass(o, 6000), 0.4); },                                 // digital alarm clock: four beeps
  freeze: () => { const o = buf(1.4), sw = bandpass(noise(0.9, 0.01, 0.25), 2500, 2.2, 9000); for (let i = 0; i < sw.length; i++) sw[i] *= Math.pow(i / sw.length, 0.6) * (0.55 + 0.45 * Math.sign(Math.sin(i / SR * TAU * (22 + 60 * i / sw.length))));
    mixin(o, sw); for (let i = 0; i < 16; i++) mixin(o, decay(tone(0.12, 3200 + 5200 * Math.abs(rnd())), 0.025), 0.3, 0.05 + i * 0.05 + Math.abs(rnd()) * 0.02); mixin(o, decay(tone(0.55, 6270), 0.16), 0.4, 0.82); return norm(o, 0.5); },   // ice racing across a surface, ends on a glassy ping
  clink: () => { const o = buf(0.5); [[3520, 1], [5274, 0.6], [7040, 0.3]].forEach(([f, g], i) => mixin(o, decay(tone(0.5, f), 0.1 / (1 + i)), g)); mixin(o, decay(highpass(noise(0.02), 4000), 0.004), 0.5); return norm(o, 0.4); },   // an ice cube
  shiver: () => { const o = buf(0.6); for (let k = 0; k < 11; k++) mixin(o, decay(bandpass(noise(0.03), 2600 + 500 * (k % 2), 5), 0.005), 1, k * 0.052); return norm(o, 0.3); },                           // chattering teeth
  glide: () => { const o = bandpass(noise(0.7, 0.05, 0.3), 5200, 3, 3000); for (let i = 0; i < o.length; i++) o[i] *= Math.pow(Math.sin(Math.PI * i / o.length), 0.8); return norm(highpass(o, 1800), 0.3); },          // a skate blade carving the ice
  slip: () => { const o = buf(0.5); [0, 0.11, 0.2, 0.28].forEach((at, i) => mixin(o, tone(0.09, t => 900 + 700 * Math.sin(t / 0.09 * Math.PI) + i * 120, 'sine', 0.008, 0.03), 0.8, at)); return norm(o, 0.32); },      // feet scrabbling on ice (rubbery squeaks)
  purr: c => { const d = c.dur ?? 1.6, o = lowpass(noise(d, 0.08, 0.25), 260); for (let i = 0; i < o.length; i++) { const t = i / SR, ph = (t * 26) % 1, br = 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, (t % 1.1) / 1.1)); o[i] *= (0.25 + 0.75 * Math.pow(Math.sin(Math.PI * ph), 3)) * br; } mixin(o, tone(d, t => 26 + 2 * Math.sin(t * 3), 'saw', 0.08, 0.25), 0.05); return norm(lowpass(o, 420), 0.5); },   // a cat's purr: low rumble pulsing about 26 times a second (squint_blink)
  slurp: () => { const o = bandpass(noise(0.45, 0.04, 0.08), 500, 5, 2600); for (let i = 0; i < o.length; i++) o[i] *= 0.6 + 0.4 * Math.sin(i / SR * TAU * 31); mixin(o, decay(tone(0.1, t => 300 + 900 * t), 0.04), 0.5, 0.4); return norm(o, 0.4); },   // a smug sip
};

// ------------------------------------------------------------------ music (sections switch at the timeline's music cues)
const music = [new Float32Array(N), new Float32Array(N)], sfx = [new Float32Array(N), new Float32Array(N)];
const put = (bus, x, t, gain = 1, pan = 0) => { const o = Math.round(t * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < x.length && i + o < N; i++) { if (i + o < 0) continue; bus[0][i + o] += x[i] * gl * 1.414; bus[1][i + o] += x[i] * gr * 1.414; } };
const sections = tl.music.map((m, i) => ({ ...m, end: tl.music[i + 1]?.t ?? tl.duration }));
const sin2 = i => Math.sin(i * 1.7) * 0.4;
const shaker = () => norm(decay(highpass(noise(0.05), 5000), 0.012), 0.2);
const block = f => norm(decay(bandpass(noise(0.06), f, 8), 0.012), 0.5);
const FILE_MUSIC = !!(script.music?.file || Object.values(script.music?.cues ?? {}).some(c => c?.track));
if (!FILE_MUSIC) for (const s of sections) {
  const len = s.end - s.t, tail = Math.round(s.end * SR), start = [music[0].slice(), music[1].slice()];
  const note = (m, t, dur, g, pan = 0, bright = 0.6) => { if (t < len - 0.02) put(music, pluck(mtof(m), dur, bright), s.t + t, g, pan); };
  if (s.name === 'sneak') {                       // tiptoe pizzicato in A minor, 104 bpm
    const b = 60 / 104, bass = [45, 52, 45, 52, 43, 50, 44, 52], mel = [69, null, 72, null, 76, 75, 76, null, 69, null, 72, null, 74, 73, 74, null];
    for (let i = 0; i * b < len; i++) { note(bass[i % 8], i * b, 0.5, 0.5, -0.15, 0.35); if (i % 2) put(music, shaker(), s.t + i * b + b / 2, 0.5, 0.3); }
    for (let i = 0; i * b / 2 < len; i++) { const m = mel[i % 16]; if (m) note(m + 12, i * b / 2, 0.3, 0.26, 0.25, 0.8); }
  } else if (s.name === 'tension') {              // low drone + heartbeat + creeping minor seconds
    const d = buf(len); for (const [m, g] of [[33, 1], [45, 0.5], [46, 0.22], [52, 0.3]]) mixin(d, tone(len, t => mtof(m) * (1 + 0.004 * Math.sin(t * 5.2 + m)), 'saw', 1.2, 0.3), g);
    lowpass(d, 520); for (let i = 0; i < d.length; i++) d[i] *= 0.75 + 0.25 * Math.sin(i / SR * TAU * 6.5); put(music, norm(d, 0.36), s.t, 1, 0);
    const b = 60 / 92; for (let i = 0; i * b < len; i++) { put(music, SFX.thud(), s.t + i * b, 0.42); put(music, SFX.thud(), s.t + i * b + 0.17, 0.26);
      if (i % 4 === 2) note([81, 82, 80, 79][(i >> 2) % 4], i * b, 0.9, 0.2, 0.4, 0.9); if (i % 2) note(57 + (i % 4 === 3 ? 1 : 0), i * b + b / 2, 0.4, 0.26, -0.3, 0.4); }
  } else if (s.name === 'comedy') {               // bouncy oom-pah in C major, 132 bpm
    const b = 60 / 132, bass = [48, 55, 43, 55, 41, 53, 43, 55], mel = [76, 79, 81, 79, 76, 72, 74, null, 77, 81, 84, 81, 79, 76, 74, null];
    for (let i = 0; i * b < len; i++) { note(bass[i % 8], i * b, 0.4, 0.5, -0.1, 0.4); put(music, block(i % 2 ? 2100 : 1500), s.t + i * b + b / 2, 0.22, 0.35);
      if (i % 2) { note(64, i * b, 0.2, 0.2, 0.2); note(67, i * b, 0.2, 0.2, 0.2); } }
    for (let i = 0; i * b / 2 < len; i++) { const m = mel[(i >> 1) % 16]; if (m && i % 2 === 0) note(m, i * b / 2, 0.32, 0.3, 0.2, 0.85); }
  } else if (s.name === 'happy') {                // sunny day: light skipping tune in G major, 120 bpm
    const b = 60 / 120, bass = [43, 50, 47, 50, 48, 55, 50, 54], mel = [79, 83, 86, 83, 81, 79, 78, null, 76, 79, 83, 79, 81, 83, 86, null];
    for (let i = 0; i * b < len; i++) { note(bass[i % 8], i * b, 0.4, 0.46, -0.1, 0.4); put(music, shaker(), s.t + i * b + b / 2, 0.45, 0.3); if (i % 2) { note(62, i * b, 0.18, 0.16, 0.25); note(67, i * b, 0.18, 0.16, 0.25); } }
    for (let i = 0; i * b / 2 < len; i++) { const m = mel[i % 16]; if (m) note(m, i * b / 2, 0.35, 0.27, 0.2, 0.85); }
  } else if (s.name === 'dream') {                // candy daydream: music-box arpeggios + bell shimmer
    const b = 60 / 150, arp = [72, 76, 79, 84, 88, 84, 79, 76, 74, 77, 81, 86, 89, 86, 81, 77];
    for (let i = 0; i * b / 2 < len; i++) { note(arp[i % 16] + 12, i * b / 2, 0.6, 0.24, sin2(i), 0.95); if (i % 4 === 0) note(arp[i % 16] - 24, i * b / 2, 0.8, 0.4, 0, 0.4); }
  } else if (s.name === 'drumroll') {             // snare roll that stops dead for the reveal
    const roll = Math.min(len, 1.2); for (let t = 0; t < roll; t += 0.035) put(music, norm(decay(bandpass(noise(0.05), 1900, 1.2), 0.012), 0.5), s.t + t, 0.35 + 0.5 * t / roll, 0);
  } else if (s.name === 'panic') {                // frantic chromatic gallop
    const b = 60 / 176; for (let i = 0; i * b / 2 < len; i++) { note(72 + [0, 1, 3, 4, 6, 7, 9, 10, 12, 10, 9, 7, 6, 4, 3, 1][i % 16], i * b / 2, 0.14, 0.32, (i % 2) * 0.5 - 0.25, 0.9);
      if (i % 2 === 0) note(i % 4 ? 43 : 36, i * b / 2, 0.2, 0.5, 0, 0.4); put(music, shaker(), s.t + i * b / 2, 0.55, 0.3); }
  } else if (s.name === 'button') {               // cheeky "ta-da" to close (and loop back to the top)
    [[60, 0.55], [64, 0.55], [67, 0.55], [72, 0.75], [76, 0.95], [79, 0.95], [84, 0.95]].forEach(([m, t]) => note(m, t, 0.7, 0.34, (m - 72) / 30, 0.85));
    [43, 47, 48].forEach((m, i) => note(m, 0.15 + i * 0.2, 0.3, 0.45, 0, 0.4));
  }
  // nothing from this section rings past its end (hard musical stops: "stop" = record-scratch silence)
  const fade = Math.round(0.07 * SR);
  for (const c of [0, 1]) { for (let i = tail - fade; i < N; i++) { if (i < 0) continue; const k = i < tail ? (tail - i) / fade : 0; music[c][i] = start[c][i] + (music[c][i] - start[c][i]) * k; } }
}
if (FILE_MUSIC) fileMusic(); else {
for (const c of [0, 1]) for (let i = 0; i < N; i++) music[c][i] *= 0.6;
// one small room reverb on the music for glue (4 feedback combs)
for (const c of [0, 1]) { const dry = music[c].slice(); for (const [d, g] of [[0.0297 + c * 0.001, 0.72], [0.0371, 0.7], [0.0411 + c * 0.0013, 0.68], [0.0437, 0.66]]) { const D = Math.round(d * SR), y = new Float32Array(N); for (let i = D; i < N; i++) y[i] = dry[i - D] + y[i - D] * g; for (let i = 0; i < N; i++) music[c][i] += y[i] * 0.045; } }
}

// the last notes ring on for half a second instead of being chopped off: the final 0.3 s go through a short reverb that only sounds after the cut
function ringOut(b) { const n = Math.round(0.3 * SR), L = Math.round(0.7 * SR); for (const ch of [0, 1]) { const R = rng('ring' + ch), h = new Float32Array(L); for (let i = 0; i < L; i++) h[i] = R.n() * Math.exp(-6.9 * i / L); let e = 0; for (const v of h) e += v * v; e = Math.sqrt(e);
    const x = new Float32Array(n + L); for (let i = 0; i < n; i++) x[i] = music[ch][b - n + i] ?? 0; const y = convolve(biquad(x, 'lp', 5000), h); for (let i = n; i < x.length && b - n + i < N; i++) music[ch][b - n + i] += y[i] / e * 0.55; } }

// Music from audio files. Two ways to point at them in script.json:
//   EP04+   "music": { "file": "audio/music_src.mp3", "cues": { name: startSec | { "endAt": sec } | "continue" } }      one file inside the episode folder
//   library "music": { "level_db": -16, "cues": { name: { "track": "christmas-comedy", "from": 16.3 | "jolly", "fadeIn": 0.03, "fadeOut": 0.07 } } }
//           tracks live in music/ and are described in music/library.json (tempo, section starts, where the ending is); "from" may name a section, "endAt": "end" lands the track's own ending.
// Each timeline music section plays its cue's slice; a cue used again resumes where it stopped; "continue" carries on the previous cue; "stop" = silence.
// { endAt } starts the cue so that the file reaches endAt exactly when the episode ends (lands the track's own ending on the last frame).
function fileMusic() {
  const cfg = script.music, lib = fs.existsSync('music/library.json') ? JSON.parse(fs.readFileSync('music/library.json')).tracks : {}, cache = {}, head = {};
  const load = c => { const key = c.track ?? cfg.file, f = c.track ? `music/${lib[c.track]?.file ?? c.track + '.mp3'}` : `${dir}/${cfg.file}`;
    if (!cache[key]) { const src = [decode(f, 'pan=mono|c0=c0'), decode(f, 'pan=mono|c0=c1')], act = [];
      for (let i = 0; i < src[0].length; i += 2400) { const r = rms(src[0], i, Math.min(src[0].length, i + 2400)); if (r > 1e-4) act.push(r); }
      const lv = Math.sqrt(act.reduce((x, r) => x + r * r, 0) / Math.max(1, act.length)); cache[key] = { src, info: lib[c.track] ?? {}, level: db(lv), gain: undb(cfg.level_db ?? LEVEL) / Math.max(1e-6, Math.sqrt(act.reduce((x, r) => x + r * r, 0) / Math.max(1, act.length))) }; }
    return cache[key]; };
  const LEVEL = tl.voices.length ? -24 : -16, perTrack = Object.values(cfg.cues).some(c => c?.track);       // nothing to duck under in a voice-free video, so the music sits 8 dB higher
  // cut on the music's own boundaries: a cue starts on the nearest note attack (not halfway through one) and leaves just before the next attack
  const onsets = t => t.on ??= (() => { const h = SR / 100, n = Math.floor(t.src[0].length / h), e = new Float32Array(n), o = new Float32Array(n), x = biquad(t.src[0], 'hp', 150); for (let i = 0; i < n; i++) e[i] = Math.log10(1e-6 + rms(x, i * h, (i + 1) * h)); for (let i = 1; i < n; i++) o[i] = Math.max(0, e[i] - e[i - 1]); return o; })();
  const strongest = (t, a, b, prefer) => { const o = onsets(t); let best = null, v = 0.12; for (let i = Math.max(1, Math.ceil(a * 100)); i <= b * 100 && i < o.length; i++) { const w = o[i] * (1 - 0.6 * Math.abs(i / 100 - prefer) / Math.max(0.05, b - a)); if (w > v) { v = w; best = i / 100; } } return best; };
  const SNAP = script.sound?.musicSnap !== false && tl.voices.length > 0;        // voice-free gags are timed to the beat grid by hand
  let last = null;
  for (const s of sections) {
    if (s.name === 'stop' || cfg.cues[s.name] == null) continue;
    let c = cfg.cues[s.name]; if (c === 'continue') c = last ? { ...last.c, from: last.at } : 0;
    if (typeof c === 'number') c = { from: c };
    const t = load(c), sec = v => typeof v === 'string' ? (v === 'end' ? t.info.end : t.info.sections?.[v]) : v;
    if (c.from != null && sec(c.from) == null || c.endAt != null && sec(c.endAt) == null) throw new Error(`music cue "${s.name}": unknown section "${c.from ?? c.endAt}" in ${c.track}`);
    let from = head[s.name] ?? (c.from != null ? sec(c.from) : sec(c.endAt) - (tl.duration - s.t)), t0 = s.t, t1 = s.end; const hard = tl.music[sections.indexOf(s) + 1]?.name === 'stop';
    if (SNAP && c.endAt == null) from = Math.max(0, (strongest(t, from - 0.3, from + 0.3, from) ?? from + 0.012) - 0.012);
    if (SNAP && c.endAt != null) { const n = strongest(t, from, from + 0.35, from); if (n != null) t0 = Math.max(s.t, s.t + n - 0.012 - from); }        // the track's own ending stays on the last frame, only the way in moves
    if (SNAP && hard) { const e = from + (s.end - s.t), n = strongest(t, e - 0.3, e, e); if (n != null && n - 0.012 - from > 0.8) t1 = s.end - (e - n) - 0.012; }
    // a passage the composer mixed far below the rest of the track (the "tender" half of the clock-tower cue sits 24 dB down) would vanish under the voices: bring it to 6 dB under the track. "asIs": true on the cue keeps it
    const act = []; for (let i = Math.round(from * SR); i < (from + s.end - s.t) * SR && i < t.src[0].length; i += 4800) { const r = rms(t.src[0], i, Math.min(t.src[0].length, i + 4800)); if (r > 1e-4) act.push(r * r); }
    const low = act.length ? 10 * Math.log10(act.reduce((x, y) => x + y) / act.length) - t.level : 0, lift = tl.voices.length && !c.asIs && low < -9 ? Math.min(20, -6 - low) : 0; if (lift) console.log(`   "${s.name}" sits ${(-low).toFixed(0)} dB under the rest of the track: lifted ${lift.toFixed(0)} dB`);
    const a = Math.round(t0 * SR), b = Math.round(t1 * SR), A0 = Math.round(s.t * SR), o = Math.round(from * SR) - A0, fi = Math.round((c.fadeIn ?? 0.03) * SR), fo = Math.round((c.fadeOut ?? 0.07) * SR), k = (perTrack ? t.gain : 1) * undb(lift);
    for (let i = a; i < b && i < N; i++) { const j = i + o; if (j < 0 || j >= t.src[0].length) continue;
      const g = Math.min(1, (i - a) / fi, (b - i) / fo) * k; music[0][i] = t.src[0][j] * g; music[1][i] = t.src[1][j] * g; }
    if (SNAP && b < N) ringOut(b);
    head[s.name] = from + (s.end - s.t); last = { c, at: head[s.name] };
    console.log(`music ${s.t.toFixed(2)}–${s.end.toFixed(2)} s  "${s.name}"  ${c.track ?? cfg.file} @ ${from.toFixed(2)}–${head[s.name].toFixed(2)} s`);
  }
  if (perTrack) return;       // library tracks are levelled per track (whole-file loudness), so a quiet intro stays quieter than the full band
  // one episode file: the bed's music sits at level_db (-24 dBFS RMS with voices), measured over the parts that play, before ducking
  const act = []; for (let i = 0; i < N; i += 2400) { const r = rms(music[0], i, Math.min(N, i + 2400)); if (r > 1e-4) act.push(r); }
  const lvl = Math.sqrt(act.reduce((x, r) => x + r * r, 0) / Math.max(1, act.length)), g = undb(cfg.level_db ?? LEVEL) / Math.max(1e-6, lvl);
  for (const ch of music) for (let i = 0; i < N; i++) ch[i] *= g;
}

// ------------------------------------------------------------------ effects: the author's cues + footsteps and movement read from the character tracks
const scene = await sceneSound(ep, dir, tl, script), manifest = fs.existsSync('music/sfx/manifest.json') ? JSON.parse(fs.readFileSync('music/sfx/manifest.json')).effects : {}, files = {}, used = {};
const fromFile = f => files[f] ||= decode(f);
// loudness of an effect: "gain" in shots.js sets how loud it FEELS (loudest 50 ms, K-weighted), so gain 0.35 is equally loud for a click, a thud and a bark
const loudOf = gain => Math.min(-10, -17 + 16 * Math.log10(Math.max(0.02, gain) / 0.35));
function render(c, i) {
  const name = c.sfx || c.name, k = used[c.file ?? name] = (used[c.file ?? name] ?? -1) + 1, R = rng(`${ep} ${name} ${k}`); let x;
  if (name === 'file') x = fromFile(`${dir}/${c.file}`).slice();                                                // a recorded effect in an episode folder
  else if (manifest[name]) { const v = manifest[name].files; x = vary(fromFile(`music/sfx/${v[(k + Math.floor(rng(ep + name).u() * v.length)) % v.length]}`), R, manifest[name].cents ?? 50); }      // recorded library: rotate the variants
  else if (FOLEY[name]) x = FOLEY[name](R, c);
  else if (SFX[name]) { x = SFX[name](c); if (k > 0) x = repitch(x, Math.pow(2, R.n() * 70 / 1200)); }           // cartoon accents: a repeat is never the same twice
  else { console.warn('unknown sfx', name); return null; }
  const loud = (c.loud ?? loudOf(c.gain ?? 1)) + (k > 0 && c.loud == null ? R.n() * 1.2 : 0); let g = undb(loud - hitLoudness(x) - 3), pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); g = Math.min(g, 0.6 / Math.max(1e-6, pk));
  return { x, g, loud };
}
const events = [...tl.cues, ...scene.events].sort((a, b) => a.t - b.t).map((c, i) => { const r = render(c, i); if (!r) return null; put(sfx, r.x, c.t, r.g, c.pan ?? 0); return { t: c.t, name: c.sfx || c.name, dur: +(r.x.length / SR).toFixed(2), loud: +r.loud.toFixed(1), ...(c.auto ? { auto: c.auto } : { beat: c.beat }), ...(c.surface ? { surface: c.surface } : {}) }; }).filter(Boolean);

// ------------------------------------------------------------------ voices
const voice = new Float32Array(N), clips = tl.voices.map(v => decode(`${dir}/${v.file}`)), who = {}, lineGain = Object.fromEntries((script.lines ?? []).map(l => [l.id, l.gain_db ?? 0]));
tl.voices.forEach((v, i) => (who[v.speaker] ??= []).push(clips[i])); const EQ = Object.fromEntries(Object.entries(who).map(([k, c]) => [k, eqFor(c)])), processed = {};
tl.voices.forEach((v, i) => { const { y } = voiceChain(clips[i], EQ[v.speaker], lineGain[v.line]); (processed[v.speaker] ??= []).push(y); const o = Math.round(v.start * SR); for (let j = 0; j < y.length && j + o < N; j++) voice[j + o] += y[j]; });
const f1 = o => ['mud', 'presence', 'sib', 'air'].map(k => `${k} ${o[k].toFixed(1)}`).join('  ');
for (const k in who) { const all = new Float32Array(processed[k].reduce((s, c) => s + c.length, 0)); let o = 0; for (const c of processed[k]) { all.set(c, o); o += c.length; } console.log(`voice ${k.padEnd(8)} tone vs body (dB): ${f1(EQ[k].measured)}  ->  ${f1(toneOf(all))}`); }

// ------------------------------------------------------------------ music level: steady while someone talks, up in the real pauses
const fadeCurve = regions => { const g = new Float32Array(N); for (const [a, b] of regions) for (let i = Math.max(0, a); i < Math.min(N, b); i++) g[i] = 1; return g; };
const smoothStep = (x, sec) => boxSmooth(boxSmooth(x, Math.round(sec * SR / 2)), Math.round(sec * SR / 2));
if (tl.voices.length) {
  const talk = []; for (const v of [...tl.voices].sort((a, b) => a.start - b.start)) { const p = talk.at(-1); if (p && v.start - p[1] < 0.7) p[1] = Math.max(p[1], v.start + v.dur - 0.1); else talk.push([v.start, v.start + v.dur - 0.1]); }
  const under = smoothStep(fadeCurve(talk.map(([a, b]) => [Math.round((a - 0.1) * SR), Math.round((b + 0.22) * SR)])), 0.2);            // down over 0.2 s, finished as the first word starts; back up over ~0.4 s after the last
  const pw = powerCurve(music, 0.1), off = (script.music?.level_db ?? -24) + 24, H = Math.round(0.1 * SR);
  const act = pw.filter(v => v > 1e-7), ref = act.length ? act.reduce((a, b) => a + b) / act.length : 0;
  const ride = new Float32Array(N).fill(1);                                                                                              // slow fader: a quiet passage of the track comes up, a loud one down (at most 5 dB)
  if (ref) { const r = Array.from(pw, (_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 15); j <= Math.min(pw.length - 1, i + 15); j++) if (pw[j] > 1e-7) { s += pw[j]; n++; } return n ? Math.max(-5, Math.min(5, 10 * Math.log10(ref / (s / n)) * 0.8)) : 0; }); for (let i = 0; i < N; i++) { const p = i / H, a = Math.min(r.length - 1, Math.floor(p)), b = Math.min(r.length - 1, a + 1); ride[i] = undb(r[a] + (r[b] - r[a]) * (p - Math.floor(p))); } }
  for (const ch of music) { const dip = biquad(ch, 'peak', 2200, 0.5, -5); for (let i = 0; i < N; i++) ch[i] = (ch[i] * (1 - under[i]) + dip[i] * under[i]) * ride[i]; }                             // while someone talks the music also makes room at 1-4 kHz, where the words are
  const p2 = powerCurve(music, 0.1).filter(v => v > 1e-7), now = p2.length ? -0.691 + 10 * Math.log10(p2.reduce((a, b) => a + b) / p2.length) : 0;
  for (const ch of music) for (let i = 0; i < N; i++) ch[i] *= undb(VOICE_LUFS + off - now + MUSIC_OPEN + (MUSIC_UNDER - MUSIC_OPEN) * under[i]);
}

// ------------------------------------------------------------------ the place: ambience + one shared reverb
const amb = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)], wetFx = [new Float32Array(N), new Float32Array(N)];
for (const kind of new Set(scene.places.map(p => p.kind))) {
  const mask = smoothStep(fadeCurve(scene.places.filter(p => p.kind === kind).map(p => [p.start <= 0 ? -SR : Math.round(p.start * SR), p.end >= tl.duration - 0.01 ? N + SR : Math.round(p.end * SR)])), 0.16), bed = bedOf(kind, tl.duration, ep), K = KINDS[kind];
  for (const c of [0, 1]) { for (let i = 0; i < N; i++) amb[c][i] += bed[c][i] * mask[i]; if (K.wet < -60) continue;
    const h = impulse(kind, c), send = new Float32Array(N), sv = new Float32Array(N); for (let i = 0; i < N; i++) { send[i] = sfx[c][i] * mask[i]; sv[i] = voice[i] * mask[i]; }
    const a = convolve(send, h), gf = undb(K.wet + 5); for (let i = 0; i < N; i++) wetFx[c][i] += a[i] * gf;
    if (!scene.narrated) { const b = convolve(sv, h), gv = undb(K.wet); for (let i = 0; i < N; i++) wet[c][i] += b[i] * gv; } }
}
{ const f = Math.round(0.02 * SR); for (const c of amb) for (let i = 0; i < f; i++) { c[i] *= i / f; c[N - 1 - i] *= i / f; } }

// ------------------------------------------------------------------ keep every word clear: effects step back under a word, then the music if that is not enough
const win = (s, e) => [Math.max(0, Math.round(s * SR)), Math.min(N, Math.round(e * SR))], tFx = new Float32Array(N).fill(1), tMu = new Float32Array(N).fill(1);
const words = tl.captions.map(w => ({ ...w, s: w.startMs / 1000, e: Math.max(w.endMs / 1000, w.startMs / 1000 + 0.12) })).filter(w => db(rms(voice, ...win(w.s, w.e))) > -38);       // a caption timed over silence has no word to protect
let bed, gFx, gMu;
// measured twice: full range, and through a phone speaker (nothing below 300 Hz), where the low half of a voice is gone but a bright effect is not
const phone = x => biquad(biquad(x, 'hp', 300), 'hp', 300), fxAll = sfx.map((x, c) => x.map((v, i) => v + wetFx[c][i])), VIEWS = [{ need: MARGIN_DB, v: voice, fx: fxAll, mu: music, am: amb }];
if (words.length) VIEWS.push({ need: 6.5, v: phone(voice), fx: fxAll.map(phone), mu: music.map(phone), am: amb.map(phone) });
const lvl = (x, g, a, b) => { let s = 0; for (let i = a; i < b; i++) s += (x[i] * g[i]) ** 2; return s / Math.max(1, b - a); }, db10 = e => 10 * Math.log10(e + 1e-14);
for (let pass = 0; pass < 12; pass++) {
  gFx = boxSmooth(tFx, Math.round(0.02 * SR)); gMu = boxSmooth(tMu, Math.round(0.12 * SR)); let worst = Infinity;                       // gMu also carries the ambience: under a whispered word the whole place steps back
  for (const w of words) { const [a, b] = win(w.s, w.e); let miss = 0, fxOwns = false;
    for (const V of VIEWS) { const ch = [0, 1].map(c => [lvl(V.fx[c], gFx, a, b), lvl(V.mu[c], gMu, a, b) + lvl(V.am[c], gMu, a, b)]), top = ch[0][0] + ch[0][1] > ch[1][0] + ch[1][1] ? ch[0] : ch[1], lv = db(rms(V.v, a, b)), m = lv - db10(top[0] + top[1]); if (lv > -42 && m - V.need < miss) { miss = m - V.need; fxOwns = top[0] > top[1]; } }
    worst = Math.min(worst, miss); if (miss >= 0) continue;
    const pad = fxOwns ? 0.03 : 0.18, [a2, b2] = win(w.s - pad, w.e + pad), g = undb(Math.max(-6, miss - 0.7)), T = fxOwns ? tFx : tMu; for (let i = a2; i < b2; i++) T[i] = Math.max(fxOwns ? 0.05 : 0.08, T[i] * g); }
  if (worst >= 0 || pass === 11) { if (words.length) console.log(`word clearance: ${worst >= 0 ? `every word >= ${MARGIN_DB} dB above the bed (6.5 on a phone speaker)` : `worst word is ${(-worst).toFixed(1)} dB short`} after ${pass + 1} pass(es)`); break; }
}
bed = [0, 1].map(c => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = (music[c][i] + amb[c][i]) * gMu[i] + fxAll[c][i] * gFx[i]; return o; });
// ------------------------------------------------------------------ master: loudness target + true-peak ceiling
const mix = [0, 1].map(c => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = voice[i] + wet[c][i] + bed[c][i]; return o; }), dry = mix.map(m => m.slice());
let G = MASTER_LUFS - lufs(mix), gr = 0; for (let k = 0; k < 4; k++) { for (const c of [0, 1]) for (let i = 0; i < N; i++) mix[c][i] = dry[c][i] * undb(G); gr = limit(mix, CEILING); const d = MASTER_LUFS - lufs(mix); if (Math.abs(d) < 0.1) break; G += d; }
fs.mkdirSync(`${dir}/audio`, { recursive: true });
writeWav(`${dir}/audio/music.wav`, music.map(x => x.map((v, i) => v * gMu[i]))); writeWav(`${dir}/audio/sfx.wav`, fxAll.map(x => x.map((v, i) => v * gFx[i]))); if (process.argv.includes('--stems')) writeWav(`${dir}/audio/ambience.wav`, amb); writeWav(`${dir}/audio/bed.wav`, bed); writeWav(`${dir}/audio/voice.wav`, [voice]); writeWav(`${dir}/audio/mix.wav`, mix);
fs.writeFileSync(`${dir}/audio/events.json`, JSON.stringify({ version: 2, sig: mixSignature(tl, dir), lufs: MASTER_LUFS, ceiling: CEILING, places: scene.places, narrated: scene.narrated, walks: scene.walks, events }, null, 1));
tl.master = 'audio/mix.wav'; fs.writeFileSync(`${dir}/timeline.json`, JSON.stringify(tl));        // the video plays the master; `npm run retime` writes a new timeline without it, so a stale master is never used
console.log(`places: ${scene.places.map(p => `${p.kind} ${p.start.toFixed(1)}-${p.end.toFixed(1)}`).join(', ')}${scene.narrated ? ` | narrator ${scene.narrated} stays dry` : ''}`);
console.log(`effects: ${tl.cues.length} from the shot file + ${scene.events.length} automatic (${['step', 'paw', 'cloth', 'roll'].map(n => `${scene.events.filter(e => e.name === n).length} ${n}`).join(', ')})`);
console.log(`master: ${lufs(mix).toFixed(1)} LUFS, true peak ${truePeak(mix).toFixed(1)} dBTP, limiter at most ${gr.toFixed(1)} dB, gain ${G.toFixed(1)} dB`);
