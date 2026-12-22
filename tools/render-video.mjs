// Remotion assembly: frames + voice clips + ducked music/effects + word-by-word captions -> H.264 CRF 12 MP4.
// usage: node tools/render-video.mjs ep01 [--from 0 --to 89] [--still 120] [--wide] [--out file.mp4]
//   refuses to start when frames are missing or half written (render-frames resumes); two episodes can run at once (free port)
//   --wide: the 16:9 version from frames_wide/ (render-frames --wide) -> out/<ep>_wide.mp4 (captions as a lower third, cards with wide:false left out)
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import { framePath, pngOk, readStamps, ranges } from './lib/signature.mjs'; import { probe } from './lib/media.mjs';
import { bundle } from '@remotion/bundler'; import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
const args = process.argv.slice(2), ep = args.find(a => !a.startsWith('--') && isNaN(+a)) || 'ep01', dir = path.resolve(`episodes/${ep}`);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, wide = args.includes('--wide');
// serve the episode folder to the Remotion browser (avoids copying ~4 GB of PNG frames into the bundle)
const types = { '.png': 'image/png', '.wav': 'audio/wav', '.json': 'application/json' };
const server = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(dir) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const st = fs.statSync(f), range = req.headers.range, h = { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' };
  if (range) { const [a, b] = range.replace('bytes=', '').split('-'), s = +a, e = b ? +b : st.size - 1; res.writeHead(206, { ...h, 'Content-Range': `bytes ${s}-${e}/${st.size}`, 'Content-Length': e - s + 1 }); fs.createReadStream(f, { start: s, end: e }).pipe(res); }
  else { res.writeHead(200, { ...h, 'Content-Length': st.size }); fs.createReadStream(f).pipe(res); } });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;      // a free port, so two episodes can render side by side
// Remotion normally downloads its own Chrome Headless Shell; reuse a pre-installed one when present (CHROME_PATH overrides)
const pw = '/opt/pw-browsers'; let browserExecutable = process.env.CHROME_PATH;
if (!browserExecutable && fs.existsSync(pw)) { const d = fs.readdirSync(pw).find(n => /^chromium_headless_shell-\d+/.test(n));
  if (d) browserExecutable = fs.readdirSync(`${pw}/${d}`).map(x => `${pw}/${d}/${x}/headless_shell`).find(fs.existsSync) ?? fs.readdirSync(`${pw}/${d}`).map(x => `${pw}/${d}/${x}/chrome-headless-shell`).find(fs.existsSync); }
const common = { browserExecutable, chromiumOptions: { disableWebSecurity: true } };
{ const T = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)), fd = `${dir}/frames${wide ? '_wide' : ''}`, one = opt('still') !== undefined, a = one ? +opt('still') : +(opt('from') ?? 0), b = one ? a : +(opt('to') ?? T.frames - 1), miss = [];
  for (let f = a; f <= b; f++) if (!pngOk(framePath(fd, f))) miss.push(f);
  if (miss.length) { console.error(`STOP: ${miss.length} frame(s) missing or half written in ${fd}: ${ranges(miss).slice(0, 300)}\n      run: npm run frames -- ${ep}${wide ? ' --wide' : ''}`); process.exit(1); }
  const st = readStamps(fd), sigs = new Set(); for (let f = a; f <= b; f++) sigs.add(st[f] ?? 'unknown'); if (sigs.size > 1) console.log(`WARNING: these frames come from ${sigs.size} different versions of the shots/engine. Run: npm run frames -- ${ep}${wide ? ' --wide' : ''} --stale`); }
const serveUrl = await bundle({ entryPoint: path.resolve('remotion/src/index.ts'), publicDir: path.resolve('remotion/public') });
const timeline = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)), inputProps = { base, timeline, wide, v: String(Date.now()) };   // v = cache-buster for audio assets
const composition = await selectComposition({ serveUrl, id: 'Episode', inputProps, ...common });
fs.mkdirSync(`${dir}/out`, { recursive: true });
// Upload settings (YouTube "recommended upload encoding", Instagram Reels specs; see docs/upgrade/pipeline.md): closed GOP of half a second, 2 B-frames, full BT.709
// tags, and a ceiling under Instagram's 25 Mbps. Applies where x264 runs (Remotion's first step), not where the finished stream is copied.
const maxrate = Math.min(22000, Math.floor(270 * 8000 / Math.max(1, timeline.frames / timeline.fps)));      // kb/s; Instagram takes 300 MB at most
const ffmpegOverride = ({ type, args }) => { const i = args.lastIndexOf('libx264'); if (i < 0) return args; const o = [...args], extra = ['-g', '15', '-bf', '2', '-flags', '+cgop', '-maxrate', `${maxrate}k`, '-bufsize', `${2 * maxrate}k`, '-x264-params', 'colorprim=bt709:transfer=bt709:colormatrix=bt709'];
  if (process.env.SHOW_FFMPEG) console.log(type, args.join(' ')); o.splice(o.length - 1, 0, ...extra); return o; };
if (opt('still') !== undefined) {
  const out = opt('out', `${dir}/out/still${wide ? '_wide' : ''}_${opt('still')}.png`); await renderStill({ composition, serveUrl, inputProps, frame: +opt('still'), output: out, ...common }); console.log('wrote', out);
} else {
  const out = typeof opt('out') === 'string' ? path.resolve(opt('out')) : `${dir}/out/${ep}${wide ? '_wide' : ''}${opt('from') !== undefined ? '_preview' : ''}.mp4`, t0 = Date.now(); let last = 0;
  const tmp = out.replace(/\.mp4$/, '.tmp.mp4');              // rendered next to the target and moved into place when complete: a crash never leaves a broken MP4 under the real name
  const keepOld = () => { if (fs.existsSync(out)) { const keep = out.replace(/\.mp4$/, `.prev-${new Date(fs.statSync(out).mtimeMs).toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-')}.mp4`); fs.renameSync(out, keep); console.log('kept the previous render as', keep); } };   // never overwrite a good render with a bad one
  await renderMedia({ composition, serveUrl, inputProps, codec: 'h264', crf: 12, pixelFormat: 'yuv420p', colorSpace: 'bt709', imageFormat: 'png', audioCodec: 'aac', audioBitrate: '320k', outputLocation: tmp, ffmpegOverride, concurrency: +opt('concurrency', 1),   // 1: parallel tabs left black fragments in ~1 frame in 400 (found on the kitchen episode)
    frameRange: opt('from') !== undefined ? [+opt('from'), +opt('to')] : null, ...common,
    onProgress: p => { if (p.progress - last > 0.1) { last = p.progress; console.log(`${Math.round(p.progress * 100)}%`); } } });
  if (timeline.master && opt('from') === undefined && fs.existsSync('tools/mux-audio.mjs')) (await import('./mux-audio.mjs')).muxAudio(ep, { video: tmp });      // the finished master goes in untouched and in sync
  const n = opt('from') !== undefined ? +opt('to') - +opt('from') + 1 : timeline.frames, m = probe(tmp); if (Math.abs(m.frames - n) > 0) { console.error(`STOP: the MP4 has ${m.frames} frames, expected ${n} (kept as ${tmp})`); process.exit(1); }
  keepOld(); fs.renameSync(tmp, out);
  console.log('wrote', out, `in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
server.close(); process.exit(0);
