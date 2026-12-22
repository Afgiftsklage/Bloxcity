// Looks at every frame of the finished MP4 (small copies, about 20 s per minute of video):
//   FIRST     frame 1 black, almost empty or washed out          FRAGMENT  a black patch that the rendered PNG does not have (Remotion tabs did this about once in 400 frames)
//   WRONG     the MP4 shows another picture than the PNG with that number          (the last two need episodes/<ep>/frames)
//   node tools/check-picture.mjs dec18 [--video file.mp4]
import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { framePath } from './lib/signature.mjs'; import { probe } from './lib/media.mjs';
const args = process.argv.slice(2), ep = args[0], i = args.indexOf('--video'), dir = `episodes/${ep}`, video = i < 0 ? `${dir}/out/${ep}.mp4` : args[i + 1], p = probe(video), wide = p.w > p.h, W = wide ? 160 : 90, H = wide ? 90 : 160, N = W * H * 3, fd = `${dir}/frames${wide ? '_wide' : ''}`; let bad = 0;
const fail = m => { bad++; console.log('FAIL ' + m); };
async function* stream(input, err = 'inherit') { const c = spawn('ffmpeg', ['-v', 'error', '-nostdin', ...input, '-vf', `scale=${W}:${H}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['ignore', 'pipe', err] }); let b = Buffer.alloc(0); for await (const d of c.stdout) { b = b.length ? Buffer.concat([b, d]) : d; while (b.length >= N) { yield b.subarray(0, N); b = b.subarray(N); } } }
const have = fs.existsSync(framePath(fd, 0)) && fs.existsSync(framePath(fd, p.frames - 1)), png = have ? stream(['-framerate', '30', '-i', `${fd}/f_%05d.png`], 'ignore') : null, C = 10, cx = W / C, cy = H / C; let f = 0, n = 0; const frag = [], wrong = [];
const cell = (b, x, y) => { let s = 0; for (let v = 0; v < C; v++) for (let u = 0; u < C; u++) { const k = ((y * C + v) * W + x * C + u) * 3; s += b[k] + b[k + 1] + b[k + 2]; } return s / (3 * C * C); };
for await (const m of stream(['-i', video])) {
  if (f === 0) { let s = 0, q = 0; for (const v of m) { s += v; q += v * v; } const mean = s / N, sd = Math.sqrt(q / N - mean * mean); if (mean < 22) fail(`0 s frame 1 is almost black (brightness ${mean.toFixed(0)} of 255)`); else if (mean > 238) fail(`0 s frame 1 is almost white (${mean.toFixed(0)})`); if (sd < 14) fail(`0 s frame 1 is almost empty (contrast ${sd.toFixed(0)})`); else console.log(`frame 1: brightness ${mean.toFixed(0)}, contrast ${sd.toFixed(0)}`); }
  if (png) { const r = (await png.next()).value; if (r) { n++; const d = []; let black = 0; for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) { const a = cell(m, x, y), b = cell(r, x, y); d.push(Math.abs(a - b)); if (a < 5 && b > 22) black++; } d.sort((a, b) => a - b); if (d[d.length >> 1] > 9) wrong.push(f); else if (black) frag.push(f); } }
  f++;
}
const t = f => (f / p.fps).toFixed(2); if (frag.length) fail(`${t(frag[0])} s black fragments in ${frag.length} frame(s): ${frag.slice(0, 12).join(', ')}`); if (wrong.length) fail(`${t(wrong[0])} s ${wrong.length} frame(s) do not match their PNG: ${wrong.slice(0, 12).join(', ')}`);
console.log(`${f} frames looked at, ${png ? `${n} compared with their PNG` : 'no frames folder: only frame 1 checked'}`); process.exit(bad ? 1 : 0);
