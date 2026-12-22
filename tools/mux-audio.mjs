// Puts the finished master (audio/mix.wav) into a rendered MP4 without touching the picture (video stream is copied, no re-render).
//   1. fixes the 43 ms delay: Remotion's MP4 carries the AAC encoder's 2048 start-up samples as sound, so everything was heard 1.3 frames late;
//   2. lets you change the sound of a finished video in seconds: npm run audio -- <ep>, then this.
// usage: node tools/mux-audio.mjs <ep> [--video in.mp4] [--out out.mp4]      default: episodes/<ep>/out/<ep>.mp4, replaced in place
// Proves the result: decodes it again and fails if the sound is more than 5 ms off, misses the loudness target or peaks above -0.8 dBTP.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
import { SR, decode, writeWav } from './lib/wav.mjs'; import { fft, limit, lufs, truePeak } from './lib/dsp.mjs';
const secs = f => +execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', f]).toString().trim();
export function lagMs(a, b) {      // how much later a is than b (ms), from the loudest 1.3 s of b
  const n = 1 << 17, m = 1 << 16, W = 4800; let at = 0, best = -1; for (let i = 0; i + m < b.length; i += W) { let e = 0; for (let j = i; j < i + m; j += 7) e += b[j] ** 2; if (e > best) { best = e; at = i; } }
  const pad = Math.min(at, m / 4), ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n); for (let i = 0; i < n - m / 2 && at - pad + i < a.length; i++) ar[i] = a[at - pad + i]; for (let i = 0; i < m && at + i < b.length; i++) br[i] = b[at + i];
  fft(ar, ai); fft(br, bi); for (let i = 0; i < n; i++) { const r = ar[i] * br[i] + ai[i] * bi[i]; ai[i] = ai[i] * br[i] - ar[i] * bi[i]; ar[i] = r; } fft(ar, ai, true); let k = 0; for (let i = 0; i < n; i++) if (ar[i] > ar[k]) k = i; return ((k > n / 2 ? k - n : k) - pad) / SR * 1000;
}
export function muxAudio(ep, { video, out } = {}) {
  const dir = `episodes/${ep}`, mix = `${dir}/audio/mix.wav`; video ??= `${dir}/out/${ep}.mp4`; out ??= video; const tmp = out.replace(/\.mp4$/, '.mux-tmp.mp4'), before = lagMs(decode(video), decode(mix));
  const want = JSON.parse(fs.readFileSync(`${dir}/audio/events.json`)).lufs, vd = secs(video), ad = decode(mix).length / SR; if (Math.abs(vd - ad) > 0.1) throw new Error(`picture ${vd.toFixed(2)} s, sound ${ad.toFixed(2)} s: this video was not rendered from this timeline`);
  // AAC can overshoot the ceiling by 0.5-2 dB on sharp clicks: encode, measure, lower the ceiling by exactly that much and encode again
  const ref = decode(mix), src = [ref, decode(mix, 'pan=mono|c0=c1')], wav = tmp.replace(/mp4$/, 'wav'); let ceil = -1.5, lag, l, tp;
  for (let k = 0; k < 4; k++) {
    if (k) { const y = src.map(x => x.slice()); limit(y, ceil); writeWav(wav, y); }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-i', k ? wav : mix, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', tmp]);
    const L = decode(tmp, 'pan=mono|c0=c0'), R = decode(tmp, 'pan=mono|c0=c1'); lag = lagMs(L, ref); l = lufs([L, R]); tp = truePeak([L, R]); if (tp <= -0.8) break; ceil -= tp + 1;
  }
  fs.rmSync(wav, { force: true });
  if (Math.abs(lag) > 5 || Math.abs(l - want) > 1 || tp > -0.8) { fs.unlinkSync(tmp); throw new Error(`mux check failed (the video keeps its old sound): lag ${lag.toFixed(1)} ms, ${l.toFixed(1)} LUFS, ${tp.toFixed(1)} dBTP`); }
  fs.renameSync(tmp, out); console.log(`sound in ${out}: ${lag.toFixed(1)} ms off (was ${before.toFixed(1)}), ${l.toFixed(1)} LUFS, true peak ${tp.toFixed(1)} dBTP`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) { const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i < 0 ? undefined : a[i + 1]; }; muxAudio(a[0], { video: opt('video'), out: opt('out') }); }
