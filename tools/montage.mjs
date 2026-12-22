// Quick montage of rendered frames (or video stills) for review: node tools/montage.mjs out.jpg file1.png file2.png …
//   --cols 6  --w 360 (tile width)  --labels "a|b|c" (a caption bar on each tile)
//   --rows "old:dir1|new:dir2"  one labelled row per folder of frames, every --step 3rd file (--from / --to = frame numbers in the file names): judge a camera
//   move's start, middle and stop, or two versions of the same seconds under each other
import fs from 'node:fs'; import sharp from 'sharp';
const args = process.argv.slice(2), o = {}, pos = []; while (args.length) { const a = args.shift(); if (a.startsWith('--')) o[a.slice(2)] = args.shift(); else pos.push(a); }
const [out, ...files] = pos; let cols = +(o.cols ?? 6), labels = o.labels?.split('|') ?? [];
if (o.rows) { labels = []; const rows = o.rows.split('|').map(r => { const i = r.indexOf(':'), dir = r.slice(i + 1), num = f => +f.match(/(\d+)\.\w+$/)[1];
    return fs.readdirSync(dir).filter(f => /\d+\.(png|jpe?g)$/.test(f) && num(f) >= +(o.from ?? 0) && num(f) <= +(o.to ?? 1e9)).sort((a, b) => num(a) - num(b)).filter(f => (num(f) - +(o.from ?? 0)) % +(o.step ?? 3) === 0).map(f => ({ f: `${dir}/${f}`, l: `${r.slice(0, i)} ${(num(f) / 30).toFixed(2)} s` })); });
  cols = Math.max(...rows.map(r => r.length)); for (const r of rows) for (let i = 0; i < cols; i++) { files.push(r[i]?.f ?? null); labels.push(r[i]?.l ?? ''); } }
const w = +(o.w ?? 360), h = Math.round(w * 16 / 9), esc = s => s.replace(/[<&]/g, c => ({ '<': '&lt;', '&': '&amp;' })[c]);
const t = (await Promise.all(files.map(async (f, i) => f && ({ input: await sharp(await sharp(f).resize(w, h).toBuffer()).composite(labels[i] ? [{ input: Buffer.from(`<svg width="${w}" height="26"><rect width="${w}" height="26" fill="#000" fill-opacity="0.7"/><text x="6" y="18" font-family="DejaVu Sans, sans-serif" font-size="${w < 220 ? 11 : 15}" font-weight="bold" fill="#fff">${esc(labels[i])}</text></svg>`), top: 0, left: 0 }] : []).toBuffer(), left: (i % cols) * w, top: Math.floor(i / cols) * h })))).filter(Boolean);
await sharp({ create: { width: Math.min(cols, files.length) * w, height: Math.ceil(files.length / cols) * h, channels: 3, background: '#000' } }).composite(t).jpeg({ quality: 88 }).toFile(out);
