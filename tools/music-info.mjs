// Profile of a music file, for picking cue points: loudness per second, tempo, beat grid, where the track really ends.
// usage: node tools/music-info.mjs music/christmas-comedy.mp3 [--beats]      (prints; writes nothing)
import { SR, decode, rms, db } from './lib/wav.mjs';
const file = process.argv[2], x = decode(file, 'pan=mono|c0=0.5*c0+0.5*c1'), dur = x.length / SR;
// onset strength: half-wave rectified energy rise in 10 ms hops, after a ~150 Hz high-pass (so the bass does not smear it)
const hop = SR / 100, n = Math.floor(x.length / hop), e = new Float32Array(n), on = new Float32Array(n);
{ let y = 0; const a = 1 - Math.exp(-2 * Math.PI * 150 / SR); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j++) { y += a * (x[j] - y); const h = x[j] - y; s += h * h; } e[i] = Math.log10(1e-7 + s / hop); } }
for (let i = 1; i < n; i++) on[i] = Math.max(0, e[i] - e[i - 1]);
// tempo: autocorrelation of the onset curve, 70–180 bpm
let best = { bpm: 0, v: -1 }; const cand = [];
for (let bpm = 70; bpm <= 180; bpm += 0.25) { const lag = 6000 / bpm; let v = 0; for (let i = 0; i + lag * 4 < n; i++) { const a = on[i]; if (a) v += a * (on[Math.round(i + lag)] + 0.5 * on[Math.round(i + lag * 2)] + 0.25 * on[Math.round(i + lag * 4)]); } cand.push({ bpm, v }); if (v > best.v) best = { bpm, v }; }
// beat phase: the offset whose comb collects the most onset energy
const lag = 6000 / best.bpm; let ph = 0, pv = -1;
for (let p = 0; p < lag; p++) { let v = 0; for (let k = 0; p + k * lag < n; k++) v += on[Math.round(p + k * lag)] + 0.5 * (on[Math.round(p + k * lag) - 1] || 0) + 0.5 * (on[Math.round(p + k * lag) + 1] || 0); if (v > pv) { pv = v; ph = p; } }
const top = cand.sort((a, b) => b.v - a.v).filter((c, i, a) => a.findIndex(d => Math.abs(d.bpm - c.bpm) < 3) === i).slice(0, 4);
let end = n - 1; while (end > 0 && db(rms(x, end * hop, (end + 1) * hop)) < -50) end--;
console.log(`${file}: ${dur.toFixed(2)} s | overall ${db(rms(x)).toFixed(1)} dB rms | sound ends at ${(end / 100).toFixed(2)} s`);
console.log(`tempo ${best.bpm} bpm (candidates ${top.map(c => c.bpm).join(', ')}) | beat = ${(60 / best.bpm).toFixed(3)} s | first beat at ${(ph / 100).toFixed(2)} s`);
console.log('loudness per second (dB rms; a jump = a new section):');
let row = ''; for (let s = 0; s < dur; s++) { row += String(Math.round(db(rms(x, s * SR, Math.min(x.length, (s + 1) * SR)))).toString().padStart(4)); if (s % 20 === 19) { console.log(String(s - 19).padStart(4) + 's |' + row); row = ''; } } if (row) console.log(String(Math.floor(dur / 20) * 20).padStart(4) + 's |' + row);
if (process.argv.includes('--beats')) { const b = []; for (let k = 0; ph / 100 + k * 60 / best.bpm < dur; k++) b.push((ph / 100 + k * 60 / best.bpm).toFixed(2)); console.log('beats: ' + b.join(' ')); }
