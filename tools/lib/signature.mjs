// A short fingerprint of everything that decides what the frames look like: the shots, the timing, the lip-sync, the engine and the models.
// render-frames stores it per frame (frames/stamps.json), so a half-updated frames folder can't pass for a finished one.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const ROOT = path.resolve(import.meta.dirname, '../..');
const walk = d => !fs.existsSync(d) ? [] : fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
export function renderSignature(ep) {
  const h = createHash('sha1'), dir = path.join(ROOT, 'episodes', ep);
  for (const f of walk(path.join(ROOT, 'web/src'))) if (!/lib-view/.test(f)) h.update(f.slice(ROOT.length)).update(fs.readFileSync(f));
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) h.update(f).update(fs.readFileSync(path.join(dir, f)));
  const { captions, cues, music, cards, master, ...tl } = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'))); h.update(JSON.stringify(tl));      // words on screen and sound don't touch the frames
  for (const f of walk(path.join(ROOT, 'web/public'))) h.update(f.slice(ROOT.length) + fs.statSync(f).size);
  return h.digest('hex').slice(0, 10);
}
export const readStamps = d => { try { return JSON.parse(fs.readFileSync(path.join(d, 'stamps.json'))); } catch { return {}; } };       // { "123": "a1b2c3d4e5" }
export const writeStamps = (d, s) => { const t = path.join(d, `stamps.json.${process.pid}`); fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, path.join(d, 'stamps.json')); };
export const framePath = (d, f) => path.join(d, `f_${String(f).padStart(5, '0')}.png`);
// complete PNG = ends with its IEND chunk (a killed render used to leave half a file, which "resume" then skipped)
export function pngOk(f) { try { const fd = fs.openSync(f, 'r'), n = fs.fstatSync(fd).size, b = Buffer.alloc(8); if (n > 1000) fs.readSync(fd, b, 0, 8, n - 8); fs.closeSync(fd); return b.toString('latin1', 0, 4) === 'IEND'; } catch { return false; } }
export const ranges = list => { const o = []; for (const f of [...list].sort((a, b) => a - b)) { const l = o.at(-1); if (l && f === l[1] + 1) l[1] = f; else o.push([f, f]); } return o.map(([a, b]) => a === b ? `${a}` : `${a}-${b}`).join(', '); };
