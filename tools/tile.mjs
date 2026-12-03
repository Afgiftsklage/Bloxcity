import sharp from 'sharp'; import fs from 'node:fs';
const [dir, out, cols = 4, tw = 400] = process.argv.slice(2); const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).sort();
const th = Math.round(tw * 16 / 9), rows = Math.ceil(files.length / cols);
const tiles = await Promise.all(files.map(async (f, k) => ({ input: await sharp(`${dir}/${f}`).resize(+tw, th).jpeg().toBuffer(), left: (k % cols) * (+tw + 4), top: Math.floor(k / cols) * (th + 4) })));
await sharp({ create: { width: cols * (+tw + 4), height: rows * (th + 4), channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 86 }).toFile(out);
