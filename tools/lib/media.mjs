// Small shared helpers for the review tools (compare, qa, make): ffmpeg/ffprobe calls, frame access, labels.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import sharp from 'sharp';
export const run = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { maxBuffer: 1 << 30, ...o }); if (r.error) throw r.error; if (r.status !== 0) throw new Error(`${cmd} failed (${r.status}): ${String(r.stderr).trim().split('\n').slice(-4).join(' | ')}`); return r.stdout; };
export const ffmpeg = args => run(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-nostdin', '-y', ...args]);
const isImg = f => /\.(png|jpe?g)$/i.test(f);
export function probe(file) {                          // video facts as plain numbers
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file])), v = j.streams.find(s => s.codec_type === 'video'), a = j.streams.find(s => s.codec_type === 'audio');
  const [n, d] = (v?.r_frame_rate ?? '30/1').split('/').map(Number); return { v, a, fps: n / d, w: v?.width, h: v?.height, duration: +(v?.duration ?? j.format.duration), frames: +(v?.nb_frames ?? 0), size: +j.format.size };
}
// a video file, a folder of f_00000.png frames, or one picture -> { kind, fps, first, last, frame(n) -> Buffer }
export function source(p, fps = 30) {
  if (!fs.existsSync(p)) throw new Error('not found: ' + p);
  if (fs.statSync(p).isDirectory()) {
    const files = fs.readdirSync(p).filter(f => isImg(f) && /(\d+)\.\w+$/.test(f)).sort((a, b) => num(a) - num(b)); if (!files.length) throw new Error('no numbered pictures in ' + p);
    const by = new Map(files.map(f => [num(f), path.join(p, f)])); return { kind: 'dir', path: p, fps, first: num(files[0]), last: num(files.at(-1)), by, frame: async n => { const f = by.get(n); if (!f) throw new Error(`frame ${n} is not in ${p}`); return fs.readFileSync(f); } };
  }
  if (isImg(p)) return { kind: 'image', path: p, fps, first: 0, last: 0, frame: async () => fs.readFileSync(p) };
  const m = probe(p); return { kind: 'video', path: p, fps: m.fps, first: 0, last: Math.max(0, (m.frames || Math.round(m.duration * m.fps)) - 1), audio: !!m.a, w: m.w, h: m.h,
    frame: async n => run('ffmpeg', ['-v', 'error', '-nostdin', '-ss', Math.max(0, (n - 0.25) / m.fps).toFixed(4), '-i', p, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-']) };
}
const num = f => +f.match(/(\d+)\.\w+$/)[1];
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const label = (text, w, h = 34, { bg = '#15151a', fg = '#fff', size = Math.round(h * 0.56) } = {}) => Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}"/><text x="10" y="${Math.round(h * 0.69)}" font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" font-weight="bold" fill="${fg}">${esc(text)}</text></svg>`);
// tiles = [{ img: Buffer, text, bad }] -> one sheet with a label bar above every tile
export async function sheet(tiles, out, { cols = 6, w = 270, h = 480, gap = 6, bar = 30, quality = 88 } = {}) {
  const rows = Math.ceil(tiles.length / cols), comp = [];
  for (const [i, t] of tiles.entries()) { const left = gap + (i % cols) * (w + gap), top = gap + Math.floor(i / cols) * (h + bar + gap);
    comp.push({ input: label(t.text ?? '', w, bar, t.bad ? { bg: '#c0392b' } : {}), left, top }, { input: await sharp(t.img).resize(w, h, { fit: 'contain', background: '#000' }).toBuffer(), left, top: top + bar }); }
  await sharp({ create: { width: gap + Math.min(cols, tiles.length) * (w + gap), height: gap + rows * (h + bar + gap), channels: 3, background: '#2a2a33' } }).composite(comp).jpeg({ quality }).toFile(out); return out;
}
