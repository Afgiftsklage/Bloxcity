// Labelled before/after. A and B are each an MP4, a folder of numbered frames (episodes/<ep>/frames) or one picture; any mix works.
//   node tools/compare.mjs <A> <B> out.mp4  [--labels "before,after"] [--from 0 --to 12 (seconds)] [--audio a|b|none]     side-by-side video (default audio: b)
//   node tools/compare.mjs <A> <B> out.jpg  [--at 0,3.5,12 (seconds) | --frames 0,105,360 | --every 5 (seconds)]            still sheet: one A|B pair per moment
//   --shift 0.4: B is that much later than A (a re-cut);  --diff: adds |A - B| x8 as a third picture (stills);  --height 1280 (video: height of each side)
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { ffmpeg, source, label, sheet } from './lib/media.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1]?.startsWith('--') && args[i - 1] !== '--diff')); if (pos.length < 3) { console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm, '')); process.exit(1); }
const [pa, pb, out] = pos, A = source(pa), B = source(pb), fps = A.fps, L = String(opt('labels', 'before,after')).split(',').map(s => s.trim()), shift = Math.round(+opt('shift', 0) * fps); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
if (Math.abs(A.fps - B.fps) > 0.01) console.log(`note: A is ${A.fps} fps, B is ${B.fps} fps`);
const f0 = Math.max(A.first, B.first - shift), f1 = Math.min(A.last, B.last - shift);
if (/\.mp4$/i.test(out)) {
  if (A.kind === 'image' || B.kind === 'image') throw new Error('a video needs two videos or frame folders');
  const a = Math.max(f0, Math.round(+opt('from', 0) * fps)), b = Math.min(f1, opt('to') !== undefined ? Math.round(+opt('to') * fps) - 1 : Infinity), n = b - a + 1; if (n < 1) throw new Error(`A (${A.first}-${A.last}) and B (${B.first}-${B.last}) share no frames in that range`);
  const H = 2 * Math.round(+opt('height', 1280) / 2), m = await sharp(await A.frame(a)).metadata(), W = 2 * Math.round(H * m.width / m.height / 2), bar = 72, tmp = fs.mkdtempSync(path.join(path.dirname(path.resolve(out)), '.compare-'));
  const input = (S, start, tag) => {
    if (S.kind === 'video') return ['-ss', String(start / S.fps), '-i', S.path];
    const list = path.join(tmp, tag + '.txt'); let last = null; const L2 = [];                    // a list, so a folder with gaps still lines up (a missing frame holds the one before)
    for (let f = start; f < start + n; f++) { last = S.by.get(f) ?? last; if (last) L2.push(`file '${path.resolve(last)}'`, `duration ${1 / fps}`); } fs.writeFileSync(list, L2.join('\n') + '\n'); return ['-r', String(fps), '-f', 'concat', '-safe', '0', '-i', list]; };
  await sharp({ create: { width: 2 * W + 8, height: bar, channels: 3, background: '#15151a' } }).composite([{ input: label(L[0], W, bar, { bg: '#7a2e2e' }), left: 0, top: 0 }, { input: label(L[1] ?? 'after', W, bar, { bg: '#1f6b3a' }), left: W + 8, top: 0 }]).png().toFile(path.join(tmp, 'bar.png'));
  const au = opt('audio', B.audio ? 'b' : A.audio ? 'a' : 'none'), S = { a: 0, b: 1 }[au], has = S !== undefined && (S ? B : A).audio, sc = `fps=${fps},scale=${W}:${H}:flags=lanczos,setsar=1,setpts=PTS-STARTPTS`;
  try { ffmpeg([...input(A, a, 'a'), ...input(B, a + shift, 'b'), '-i', path.join(tmp, 'bar.png'), '-filter_complex', `[0:v]${sc},pad=${W + 8}:${H}:0:0:color=0x15151a[a];[1:v]${sc}[b];[a][b]hstack,pad=iw:ih+${bar}:0:${bar}[v];[v][2:v]overlay=0:0,format=yuv420p[o]`, '-map', '[o]',
    ...(has ? ['-map', `${S}:a`, '-c:a', 'aac', '-b:a', '256k'] : []), '-frames:v', String(n), '-t', String(n / fps), '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', out]); }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`wrote ${out}: ${(n / fps).toFixed(1)} s, ${L[0]} | ${L[1]}${has ? `, sound from ${au.toUpperCase()}` : ', no sound'}`);
} else {
  let list = opt('frames') ? String(opt('frames')).split(',').map(Number) : opt('at') ? String(opt('at')).split(',').map(s => Math.round(+s * fps)) : null;
  if (!list) { const st = Math.max(1, Math.round(+opt('every', Math.max(1, (f1 - f0) / fps / 7)) * fps)); list = []; for (let f = f0; f <= f1; f += st) list.push(f); if (list.length === 0) list = [0]; }
  const tiles = [], one = list.length === 1, img = A.kind === 'image' || B.kind === 'image'; if (img) list = [0];
  for (const f of list) { const x = await A.frame(f), y = await B.frame(B.kind === 'image' ? 0 : f + shift), t = img ? '' : `  ${(f / fps).toFixed(2)} s  f${f}`; tiles.push({ img: x, text: L[0] + t }, { img: y, text: (L[1] ?? 'after') + t, bad: false });
    if (opt('diff')) { const { width: w, height: h } = await sharp(x).metadata(), raw = z => sharp(z).resize(w, h, { fit: 'fill' }).removeAlpha().raw().toBuffer(), [p, q] = await Promise.all([raw(x), raw(y)]); let s = 0; for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); s += d * d; p[i] = Math.min(255, d * 8); }
      tiles.push({ img: await sharp(p, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer(), text: `diff x8  ${s ? 'PSNR ' + (10 * Math.log10(65025 * p.length / s)).toFixed(1) : 'identical'}` }); } }
  const k = opt('diff') ? 3 : 2, m = await sharp(tiles[0].img).metadata(), h = one || img ? 1280 : 800, w = Math.round(h * m.width / m.height); await sheet(tiles, out, { cols: one || img ? k : k * (list.length > 2 && k === 2 ? 2 : 1), w, h, bar: 40, quality: 90 });
  console.log(`wrote ${out}: ${list.length} moment(s), ${L[0]} | ${L[1]}`);
}
